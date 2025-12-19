const http = require('http');

http.get('http://localhost:5000/api/articles', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
        try {
            const articles = JSON.parse(data);
            console.log('--- HEALTH GUIDE VERIFICATION ---');
            console.log(`TOTAL ARTICLES: ${articles.length}`);
            articles.forEach((a, i) => {
                console.log(`\n[${i + 1}] TITLE: ${a.title}`);
                console.log(`    CATEGORY: ${a.category}`);
                console.log(`    IMAGE: ${a.image}`);
                console.log(`    SECTIONS: ${a.sections.length}`);
                console.log(`    COMMENTS: ${a.comments.length}`);

                // Check if any section image is present
                const sectionImages = a.sections.filter(s => s.type === 'image');
                console.log(`    SECTION IMAGES: ${sectionImages.length}`);
                sectionImages.forEach(img => console.log(`      - ${img.content}`));
            });
            console.log('\n--- END OF VERIFICATION ---');
        } catch (e) {
            console.error('Error parsing JSON:', e.message);
        }
    });
}).on('error', (err) => {
    console.error('Error fetching articles:', err.message);
});
