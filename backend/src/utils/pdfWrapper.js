// Custom pdf-parse wrapper to prevent debug mode execution
let pdfParseModule = null;

async function getPdfParse() {
    if (!pdfParseModule) {
        // Use a workaround to prevent pdf-parse debug mode
        // Create a temporary file to satisfy the debug mode requirement
        const fs = await import('fs');
        const path = await import('path');

        const tempDir = './temp';
        const testDataDir = './test/data';
        const testFile = './test/data/05-versions-space.pdf';

        try {
            // Create temporary directories and file to prevent error
            if (!fs.existsSync(tempDir)) {
                fs.mkdirSync(tempDir, { recursive: true });
            }
            if (!fs.existsSync(testDataDir)) {
                fs.mkdirSync(testDataDir, { recursive: true });
            }
            if (!fs.existsSync(testFile)) {
                // Create a dummy PDF header to prevent parse errors
                const dummyPdfContent = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R>>endobj 4 0 obj<</Length 44>>stream\nBT\n/F1 12 Tf\n72 720 Td\n(Hello World) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000206 00000 n \ntrailer<</Size 5/Root 1 0 R>>\nstartxref\n297\n%%EOF');
                fs.writeFileSync(testFile, dummyPdfContent);
            }

            pdfParseModule = (await import('pdf-parse')).default;

        } catch (error) {
            console.log('Warning: Could not set up pdf-parse debug environment, but continuing...');
            pdfParseModule = (await import('pdf-parse')).default;
        }
    }
    return pdfParseModule;
}

export { getPdfParse };