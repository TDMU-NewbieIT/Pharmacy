const SupportRequest = require('../models/SupportRequest');

exports.getAllRequests = async (req, res) => {
    try {
        const { status } = req.query;
        const filter = status ? { status } : {};

        const requests = await SupportRequest.find(filter)
            .sort({ createdAt: -1 })
            .select('customerName summary status assignedTo createdAt updatedAt');

        res.status(200).json(requests);
    } catch (error) {
        console.error("Lỗi khi tải danh sách:", error);
        res.status(500).json({ message: 'Lỗi server khi tải yêu cầu' });
    }
};

exports.getRequestDetail = async (req, res) => {
    try {
        const requestDetail = await SupportRequest.findById(req.params.id);

        if (!requestDetail) {
            return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
        }

        res.status(200).json(requestDetail);
    } catch (error) {
        console.error("Lỗi khi tải chi tiết:", error);
        res.status(500).json({ message: 'Lỗi server khi tải chi tiết yêu cầu' });
    }
};

exports.updateRequest = async (req, res) => {
    try {
        const { message, status } = req.body; 

        const updateFields = {};

        if (status) {
            updateFields.status = status;
        }

        if (message) {
            const newHistoryItem = {
                type: 'staff',
                message: message,
            };
            
            const currentRequest = await SupportRequest.findById(req.params.id);
            if (currentRequest && currentRequest.status === 'new') {
                updateFields.status = 'in_progress';
            }
            
            updateFields.$push = { history: newHistoryItem };
            updateFields.updatedAt = new Date();
        }
        
        const updatedRequest = await SupportRequest.findByIdAndUpdate(
            req.params.id,
            updateFields,
            { new: true, runValidators: true } 
        );

        if (!updatedRequest) {
            return res.status(404).json({ message: 'Không tìm thấy yêu cầu' });
        }

        res.status(200).json(updatedRequest);

    } catch (error) {
        console.error("Lỗi khi cập nhật:", error);
        res.status(500).json({ message: 'Lỗi server khi cập nhật yêu cầu' });
    }
};