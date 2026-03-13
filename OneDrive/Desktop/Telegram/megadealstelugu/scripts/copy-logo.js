// scripts/copy-logo.js
// Run ONCE: node scripts/copy-logo.js
// This copies the logo from Downloads or prompts you where to find it

const fs = require('fs')
const path = require('path')
const https = require('https')

const PUBLIC_DIR = path.join(__dirname, '..', 'public')

// Ensure public dir exists
if (!fs.existsSync(PUBLIC_DIR)) {
  fs.mkdirSync(PUBLIC_DIR, { recursive: true })
  console.log('✅ Created public/ folder')
}

// Check if logo already exists
const logoPath = path.join(PUBLIC_DIR, 'logo.png')
if (fs.existsSync(logoPath) && fs.statSync(logoPath).size > 1000) {
  console.log('✅ logo.png already exists in public/ folder!')
  console.log('   Size:', fs.statSync(logoPath).size, 'bytes')
  console.log('\n🚀 You can now run: npm run build')
  process.exit(0)
}

console.log('📋 INSTRUCTIONS TO ADD YOUR LOGO:')
console.log('=====================================')
console.log('')
console.log('1. Find your logo image (the Mega deals telugu logo)')
console.log('2. Copy it to this exact location:')
console.log('')
console.log('   ' + PUBLIC_DIR)
console.log('')
console.log('3. Rename the file to: logo.png')
console.log('')
console.log('4. Then run: npm run build')
console.log('')
console.log('=====================================')
console.log('The public/ folder is now open for you!')

// Open the public folder in Windows Explorer automatically
const { exec } = require('child_process')
exec(`explorer "${PUBLIC_DIR}"`, (err) => {
  if (!err) console.log('\n📂 Opened public/ folder in Windows Explorer!')
})
