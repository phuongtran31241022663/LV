# Câu lệnh dự án

> **Cập nhật:** 21/12/2026

## NPM

```bash
npm install
npm run dev
npm run build
npm test
npm run tokens
npm run design:lint
npx vitest run
npm run typecheck
npm run test:tz
npm run test:e2e
```

## SQA/QC

```bash
npm run qa:auto                              # chạy tự động các phase, dừng ở cổng duyệt
npm run qa:status                            # xem tiến độ
npm run qa:approve -- --all-critical-high    # duyệt lỗi sẽ được sửa, rồi chạy lại qa:auto
npm run test:qa                              # test của bộ điều phối
```

Chi tiết: [QA/README.md](QA/README.md).

## Tài liệu

```bash
node scripts/build-toc.mjs
```
