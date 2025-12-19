const express = require('express');
const router = express.Router();
const SupportRequest = require('../models/SupportRequest');

// Health check endpoint
router.get('/test', (req, res) => {
  res.json({ success: true, message: "Support API is reachable" });
});


// GET all support requests với pagination và filtering
router.get('/', async (req, res) => {
  try {
    const {
      status,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      startDate,
      endDate,
      search
    } = req.query;

    const query = {};

    // Filter by status
    if (status && ['new', 'in_progress', 'completed', 'closed'].includes(status)) {
      query.status = status;
    }

    // Filter by date range
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Search by customer name or summary
    if (search) {
      query.$or = [
        { customerName: { $regex: search, $options: 'i' } },
        { summary: { $regex: search, $options: 'i' } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (page - 1) * limit;

    const [requests, total] = await Promise.all([
      SupportRequest.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit)),
      SupportRequest.countDocuments(query)
    ]);

    // console.log(`[API GET /] Returning ${requests.length} of ${total} requests`);

    res.json({
      success: true,
      data: requests,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('[API GET /] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET single support request by ID
router.get('/:id', async (req, res) => {
  try {
    console.log(`[API GET /:id] Request for ID: ${req.params.id}`);
    const request = await SupportRequest.findById(req.params.id);

    if (!request) {
      console.log(`[API GET /:id] Request ${req.params.id} not found`);
      return res.status(404).json({
        success: false,
        error: 'Support request not found'
      });
    }

    console.log(`[API GET /:id] Found request: ${request._id}`);
    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error(`[API GET /:id] Error for ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// PATCH update support request status
router.patch('/:id', async (req, res) => {
  try {
    const { status, assignedTo } = req.body;
    console.log(`[API PATCH /:id] Updating ${req.params.id} to status: ${status}`);

    // Validate status
    const validStatuses = ['new', 'in_progress', 'completed', 'closed'];
    if (!status || !validStatuses.includes(status)) {
      console.log(`[API PATCH /:id] Invalid status: ${status}`);
      return res.status(400).json({
        success: false,
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`
      });
    }

    const updateData = {
      status: status,
      updatedAt: new Date()
    };

    // Nếu có assignedTo, cập nhật
    if (assignedTo) {
      updateData.assignedTo = assignedTo;
    }

    // Nếu hoàn thành, tự động assign nếu chưa có
    if (status === 'completed' && !assignedTo) {
      updateData.assignedTo = 'system_completed';
    }

    // Nếu là closed, cập nhật expiresAt (thêm 7 ngày nữa)
    if (status === 'closed') {
      updateData.expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }

    const updatedRequest = await SupportRequest.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!updatedRequest) {
      console.log(`[API PATCH /:id] Request ${req.params.id} not found for update`);
      return res.status(404).json({
        success: false,
        error: 'Support request not found'
      });
    }

    console.log(`[API PATCH /:id] Successfully updated ${req.params.id} to ${status}`);

    // Gửi socket notification
    const socketIo = req.app.get('socketIo');
    if (socketIo) {
      socketIo.emit('status_update', {
        requestId: req.params.id,
        status: status,
        assignedTo: updatedRequest.assignedTo
      });

      // Gửi full updated request cho real-time update
      socketIo.emit('request_updated', updatedRequest);

      console.log(`[API PATCH /:id] Socket events sent for ${req.params.id}`);
    }

    res.json({
      success: true,
      message: `Request status updated to ${status}`,
      data: updatedRequest
    });
  } catch (error) {
    console.error(`[API PATCH /:id] Error updating ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST create OR update support request (Upsert)
router.post('/', async (req, res) => {
  try {
    const { _id, customerName, summary, history = [] } = req.body;

    if (!_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing request ID'
      });
    }

    // Kiểm tra request đã tồn tại chưa
    let request = await SupportRequest.findById(_id);

    if (request) {
      // UPDATE existing request
      if (history.length > 0) {
        // Lấy tin nhắn mới nhất từ payload
        const newMessages = history.filter(msg =>
          !request.history.some(existing =>
            existing.time.getTime() === new Date(msg.time).getTime() &&
            existing.message === msg.message
          )
        );

        if (newMessages.length > 0) {
          request.history.push(...newMessages);
          request.updatedAt = new Date();
          // Nếu đang new -> in_progress (nếu client gửi thêm)
          if (request.status === 'new') {
            request.status = 'in_progress';
          }
          await request.save();
          console.log(`[API POST /] Updated request: ${_id}`);
        }
      }
    } else {
      // CREATE new request
      request = new SupportRequest({
        _id: _id,
        customerName: customerName || 'Khách hàng',
        summary: summary || 'Câu hỏi hỗ trợ',
        status: 'new',
        history: history,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24h từ lúc tạo
      });

      await request.save();
      console.log('[API POST /] Created new request:', _id);
    }

    // Gửi socket notification (chung cho cả create và update)
    const socketIo = req.app.get('socketIo');
    if (socketIo) {
      if (request.isNew) { // isNew chỉ true khi vừa new model chưa save? Không, mongoose reset isNew sau save.
        // Logic check tạo mới vs update ở trên đã rõ ràng, ta emit event tương ứng
        // Tuy nhiên để đơn giản, emit 'request_updated' cho cả 2 trường hợp update
      }

      // Emit event
      socketIo.emit('request_updated', request);
    }

    res.status(201).json({
      success: true,
      message: 'Support request processed successfully',
      data: request
    });
  } catch (error) {
    console.error('[API POST /] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// DELETE support request
router.delete('/:id', async (req, res) => {
  try {
    console.log(`[API DELETE] Deleting request: ${req.params.id}`);

    const deletedRequest = await SupportRequest.findByIdAndDelete(req.params.id);

    if (!deletedRequest) {
      return res.status(404).json({
        success: false,
        error: 'Support request not found'
      });
    }

    console.log(`[API DELETE] Successfully deleted: ${req.params.id}`);

    // Gửi socket notification về việc xóa
    const socketIo = req.app.get('socketIo');
    if (socketIo) {
      socketIo.emit('request_deleted', {
        requestId: req.params.id,
      });
    }

    res.json({
      success: true,
      message: 'Support request and all chat history deleted successfully',
      deletedId: req.params.id
    });
  } catch (error) {
    console.error('[API DELETE] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ================== AUTO-CLEANUP ENDPOINTS ================== //

// GET system statistics
router.get('/stats/overview', async (req, res) => {
  try {
    const stats = await SupportRequest.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          oldest: { $min: '$createdAt' },
          newest: { $max: '$createdAt' },
          avgMessages: {
            $avg: { $size: { $ifNull: ['$history', []] } }
          }
        }
      },
      {
        $project: {
          status: '$_id',
          count: 1,
          oldest: 1,
          newest: 1,
          avgMessages: { $round: ['$avgMessages', 1] },
          _id: 0
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    // Tính số request sắp hết hạn (còn < 6h)
    const sixHoursFromNow = new Date(Date.now() + 6 * 60 * 60 * 1000);
    const expiringSoon = await SupportRequest.countDocuments({
      expiresAt: { $lt: sixHoursFromNow },
      status: { $in: ['new', 'in_progress'] }
    });

    // Tính số request đã quá hạn (>24h) nhưng chưa xử lý
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const overdueRequests = await SupportRequest.countDocuments({
      createdAt: { $lt: twentyFourHoursAgo },
      status: { $in: ['new', 'in_progress'] }
    });

    // Tính tổng số tin nhắn
    const totalMessagesResult = await SupportRequest.aggregate([
      {
        $project: {
          messageCount: { $size: { $ifNull: ['$history', []] } }
        }
      },
      {
        $group: {
          _id: null,
          totalMessages: { $sum: '$messageCount' }
        }
      }
    ]);

    const totalMessages = totalMessagesResult[0]?.totalMessages || 0;

    res.json({
      success: true,
      data: {
        stats,
        expiringSoon,
        overdueRequests,
        totalMessages,
        totalRequests: stats.reduce((sum, stat) => sum + stat.count, 0),
        timestamp: new Date().toISOString(),
        cleanupStatus: {
          nextAutoCleanup: new Date(Date.now() + 60 * 60 * 1000).toISOString(), // 1 giờ nữa
          lastCleanup: req.app.get('lastCleanup') || null
        }
      }
    });
  } catch (error) {
    console.error('[Stats] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET daily activity report
router.get('/stats/daily-activity', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const daysAgo = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const dailyStats = await SupportRequest.aggregate([
      {
        $match: {
          createdAt: { $gte: daysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          newRequests: {
            $sum: { $cond: [{ $eq: ['$status', 'new'] }, 1, 0] }
          },
          completedRequests: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          totalRequests: { $sum: 1 },
          avgResponseTime: {
            $avg: {
              $cond: [
                { $gt: [{ $size: { $ifNull: ['$history', []] } }, 0] },
                {
                  $divide: [
                    {
                      $subtract: [
                        { $arrayElemAt: ['$history.time', 0] },
                        '$createdAt'
                      ]
                    },
                    60000 // convert to minutes
                  ]
                },
                null
              ]
            }
          }
        }
      },
      {
        $project: {
          date: '$_id',
          newRequests: 1,
          completedRequests: 1,
          totalRequests: 1,
          avgResponseTime: { $round: ['$avgResponseTime', 2] },
          _id: 0
        }
      },
      {
        $sort: { date: 1 }
      }
    ]);

    res.json({
      success: true,
      data: dailyStats
    });
  } catch (error) {
    console.error('[Daily Activity] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST run auto-cleanup manually
router.post('/cleanup/run', async (req, res) => {
  try {
    const { force = false } = req.body;

    console.log('[Cleanup] Starting manual cleanup...');

    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // 1. Archive old active requests (>24h)
    const archiveResult = await SupportRequest.updateMany(
      {
        createdAt: { $lt: twentyFourHoursAgo },
        status: { $in: ['new', 'in_progress'] }
      },
      {
        $set: {
          status: 'closed',
          updatedAt: new Date(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // Thêm 7 ngày
        }
      }
    );

    // 2. Xóa các request đã hoàn thành/đóng và cũ (>30 ngày)
    const deleteResult = await SupportRequest.deleteMany({
      status: { $in: ['completed', 'closed'] },
      updatedAt: { $lt: thirtyDaysAgo }
    });

    // 3. Nếu force=true, xóa cả các request đã đóng >7 ngày
    let forceDeleteResult = { deletedCount: 0 };
    if (force) {
      forceDeleteResult = await SupportRequest.deleteMany({
        status: 'closed',
        updatedAt: { $lt: sevenDaysAgo }
      });
    }

    // 4. Cleanup empty requests (không có history)
    const emptyDeleteResult = await SupportRequest.deleteMany({
      $or: [
        { history: { $exists: false } },
        { history: { $size: 0 } }
      ],
      createdAt: { $lt: sevenDaysAgo }
    });

    console.log('[Cleanup] Cleanup completed:', {
      archived: archiveResult.modifiedCount,
      deleted: deleteResult.deletedCount,
      forceDeleted: forceDeleteResult.deletedCount,
      emptyDeleted: emptyDeleteResult.deletedCount
    });

    // Lưu thời gian cleanup cuối
    req.app.set('lastCleanup', new Date().toISOString());

    // Gửi socket notification
    const socketIo = req.app.get('socketIo');
    if (socketIo) {
      socketIo.emit('cleanup_completed', {
        archived: archiveResult.modifiedCount,
        deleted: deleteResult.deletedCount + forceDeleteResult.deletedCount + emptyDeleteResult.deletedCount,
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      message: 'Cleanup completed successfully',
      data: {
        archived: archiveResult.modifiedCount,
        deleted: deleteResult.deletedCount,
        forceDeleted: forceDeleteResult.deletedCount,
        emptyDeleted: emptyDeleteResult.deletedCount,
        totalProcessed: archiveResult.modifiedCount +
          deleteResult.deletedCount +
          forceDeleteResult.deletedCount +
          emptyDeleteResult.deletedCount,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('[Cleanup] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST bulk delete old requests
router.post('/cleanup/bulk-delete', async (req, res) => {
  try {
    const { days = 30, status = ['completed', 'closed'] } = req.body;

    if (!Array.isArray(status)) {
      return res.status(400).json({
        success: false,
        error: 'Status must be an array'
      });
    }

    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    console.log(`[Bulk Delete] Deleting requests older than ${days} days with status: ${status.join(', ')}`);

    const deleteResult = await SupportRequest.deleteMany({
      status: { $in: status },
      updatedAt: { $lt: cutoffDate }
    });

    console.log(`[Bulk Delete] Deleted ${deleteResult.deletedCount} requests`);

    // Gửi socket notification
    const socketIo = req.app.get('socketIo');
    if (socketIo) {
      socketIo.emit('bulk_delete_completed', {
        deletedCount: deleteResult.deletedCount,
        days: days,
        status: status,
        timestamp: new Date().toISOString()
      });
    }

    res.json({
      success: true,
      message: `Deleted ${deleteResult.deletedCount} requests older than ${days} days`,
      data: deleteResult
    });
  } catch (error) {
    console.error('[Bulk Delete] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST batch action (delete, complete, etc.)
router.post('/batch-action', async (req, res) => {
  try {
    const { ids, action } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'ids must be a non-empty array'
      });
    }

    if (!['delete', 'complete', 'archive'].includes(action)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid action. Must be: delete, complete, or archive'
      });
    }

    console.log(`[Batch Action] Processing '${action}' for ${ids.length} requests:`, ids);

    let result = {};
    const socketIo = req.app.get('socketIo');

    if (action === 'delete') {
      const deleteRes = await SupportRequest.deleteMany({ _id: { $in: ids } });
      result = deleteRes;

      // Notify via socket
      if (socketIo) {
        ids.forEach(id => {
          socketIo.emit('request_deleted', { requestId: id });
        });
      }
    } else if (action === 'complete') {
      const updateRes = await SupportRequest.updateMany(
        { _id: { $in: ids } },
        { $set: { status: 'completed', updatedAt: new Date(), assignedTo: 'system_batch' } }
      );
      result = updateRes;

      // Notify
      if (socketIo) {
        ids.forEach(id => {
          socketIo.emit('status_update', { requestId: id, status: 'completed' });
        });
      }
    } else if (action === 'archive') { // close
      const updateRes = await SupportRequest.updateMany(
        { _id: { $in: ids } },
        { $set: { status: 'closed', updatedAt: new Date() } }
      );
      result = updateRes;

      // Notify
      if (socketIo) {
        ids.forEach(id => {
          socketIo.emit('status_update', { requestId: id, status: 'closed' });
        });
      }
    }

    res.json({
      success: true,
      message: `Batch ${action} completed for ${ids.length} items`,
      data: result
    });

  } catch (error) {
    console.error('[Batch Action] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// GET cleanup logs
router.get('/cleanup/logs', async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    // Trong thực tế, bạn nên có collection riêng cho logs
    // Ở đây tôi sẽ trả về thông tin từ app state
    const logs = [
      {
        type: 'auto_cleanup',
        timestamp: req.app.get('lastCleanup') || new Date().toISOString(),
        message: 'Last auto cleanup',
        details: {}
      }
    ];

    res.json({
      success: true,
      data: {
        logs,
        autoCleanupSchedule: 'Every 1 hour',
        retentionPolicy: {
          activeRequests: '24 hours',
          completedRequests: '30 days',
          closedRequests: '7 days (after archive)'
        }
      }
    });
  } catch (error) {
    console.error('[Cleanup Logs] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST reset expiration for a request (extend life)
router.post('/:id/extend', async (req, res) => {
  try {
    const { hours = 24 } = req.body;

    const updatedRequest = await SupportRequest.findByIdAndUpdate(
      req.params.id,
      {
        expiresAt: new Date(Date.now() + hours * 60 * 60 * 1000),
        updatedAt: new Date()
      },
      { new: true }
    );

    if (!updatedRequest) {
      return res.status(404).json({
        success: false,
        error: 'Support request not found'
      });
    }

    console.log(`[Extend] Extended request ${req.params.id} by ${hours} hours`);

    res.json({
      success: true,
      message: `Request extended by ${hours} hours`,
      data: {
        requestId: req.params.id,
        newExpiresAt: updatedRequest.expiresAt,
        extendedBy: `${hours} hours`
      }
    });
  } catch (error) {
    console.error('[Extend] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ================== BACKUP & RESTORE ================== //

// GET export all data
router.get('/export/all', async (req, res) => {
  try {
    const requests = await SupportRequest.find().lean();

    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      totalRequests: requests.length,
      requests: requests.map(request => ({
        ...request,
        _id: request._id.toString()
      }))
    };

    // Set headers for file download
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=support-backup-${Date.now()}.json`);

    res.send(JSON.stringify(exportData, null, 2));
  } catch (error) {
    console.error('[Export] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// POST import data
router.post('/import', async (req, res) => {
  try {
    const { data, mode = 'merge' } = req.body; // mode: 'merge' or 'replace'

    if (!data || !data.requests) {
      return res.status(400).json({
        success: false,
        error: 'Invalid import data format'
      });
    }

    let importResult;

    if (mode === 'replace') {
      // Xóa tất cả và import mới
      await SupportRequest.deleteMany({});
      importResult = await SupportRequest.insertMany(data.requests);
    } else {
      // Merge: chỉ thêm mới, bỏ qua trùng
      const existingIds = await SupportRequest.find({
        _id: { $in: data.requests.map(r => r._id) }
      }).select('_id');

      const existingIdSet = new Set(existingIds.map(r => r._id.toString()));
      const newRequests = data.requests.filter(r => !existingIdSet.has(r._id));

      if (newRequests.length > 0) {
        importResult = await SupportRequest.insertMany(newRequests);
      } else {
        importResult = [];
      }
    }

    console.log(`[Import] Imported ${importResult.length} requests in ${mode} mode`);

    res.json({
      success: true,
      message: `Imported ${importResult.length} requests successfully`,
      data: {
        imported: importResult.length,
        mode: mode,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('[Import] Error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;