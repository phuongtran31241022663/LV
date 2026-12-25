// Đóng gói project thành 1 file .zip gọn để gửi cho AI chat.
// Chạy: npm run pack        -> _pack/lichviet-ai.zip
//       npm run pack -- --list   chỉ in danh sách file, không tạo zip
// Không cần cài thêm thư viện. Sửa danh sách loại trừ ở ngay bên dưới.
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, relative, resolve, sep, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "_pack");
const outFile = join(outDir, "lichviet-ai.zip");

// Thư mục bị bỏ qua (ở bất kỳ cấp nào).
const EXCLUDE_DIRS = new Set([
  "node_modules", ".agents", ".git", ".github", ".figma", ".vscode", ".idea",
  "dist", "build", "coverage", "_pack",
]);
// File bị bỏ qua theo tên.
const EXCLUDE_FILES = new Set(["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "tsconfig.tsbuildinfo", ".DS_Store"]);
// Đuôi file nhị phân / nặng, AI chat không đọc được.
const EXCLUDE_EXT = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".woff", ".woff2", ".ttf", ".otf",
  ".zip", ".rar", ".7z", ".mp4", ".mov", ".pdf", ".log",
]);

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (!EXCLUDE_DIRS.has(name)) walk(full, files);
    } else if (!EXCLUDE_FILES.has(name) && !EXCLUDE_EXT.has(extname(name).toLowerCase())) {
      files.push(full);
    }
  }
  return files;
}

// --- zip writer tối giản (deflate), không phụ thuộc gói ngoài ---
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function makeZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, data, mtime } of entries) {
    const nameBuf = Buffer.from(name, "utf8");
    const comp = deflateRawSync(data);
    const crc = crc32(data);
    const d = mtime;
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // tên file UTF-8
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    locals.push(local, nameBuf, comp);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + comp.length;
  }
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}

const files = walk(root).sort();
const rel = (f) => relative(root, f).split(sep).join("/");

if (process.argv.includes("--list")) {
  console.log(files.map(rel).join("\n"));
  console.log(`\n${files.length} file`);
  process.exit(0);
}

const entries = files.map((f) => ({ name: rel(f), data: readFileSync(f), mtime: statSync(f).mtime }));
mkdirSync(outDir, { recursive: true });
writeFileSync(outFile, makeZip(entries));
const kb = (statSync(outFile).size / 1024).toFixed(0);
console.log(`Đã tạo ${outFile}\n${entries.length} file, ${kb} KB`);
