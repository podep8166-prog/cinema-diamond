const sharp = require('sharp');
const path = require('path');

async function generateIcons() {
  const inputPath = path.join(__dirname, "public", "logo.png");
  
  try {
    await sharp(inputPath)
      .resize(192, 192, { fit: 'contain', background: { r: 9, g: 9, b: 11, alpha: 1 } })
      .toFile(path.join(__dirname, "public", "icon-192x192.png"));
      
    await sharp(inputPath)
      .resize(512, 512, { fit: 'contain', background: { r: 9, g: 9, b: 11, alpha: 1 } })
      .toFile(path.join(__dirname, "public", "icon-512x512.png"));
      
    await sharp(inputPath)
      .resize(512, 512, { fit: 'contain', background: { r: 9, g: 9, b: 11, alpha: 1 } })
      .toFile(path.join(__dirname, "public", "icon-maskable-512x512.png"));
      
    console.log("Icons successfully generated with Sharp!");
  } catch (error) {
    console.error("Error generating icons:", error);
  }
}

generateIcons();
