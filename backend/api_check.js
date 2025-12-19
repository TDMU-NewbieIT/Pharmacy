const http = require('http');

http.get('http://localhost:5000/api/articles', (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
        const articles = JSON.parse(data);
        console.log('ARTICLES COUNT:', articles.length);
        articles.forEach((a, i) => {
            console.log(`\nARTICLE ${i + 1}:`);
            console.log(`ID: ${a._id}`);
            console.log(`TITLE: ${a.title}`);
            console.log(`IMAGE FIELD: ${a.image ? 'EXISTS' : 'MISSING'}`);
            console.log(`IMAGE URL: ${a.image}`);
            if (a.sections) {
                console.log(`SECTIONS: ${a.sections.length}`);
                a.sections.filter(s => s.type === 'image').forEach(s => {
                    console.log(`- SECTION IMAGE: ${s.content}`);
                });
            }
        });
    });
}).on('error', (err) => {
    console.error('Error:', err.message);
});
