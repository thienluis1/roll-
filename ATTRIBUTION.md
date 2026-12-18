# Attribution & Provenance

This application builds on Nagi / nagisanzenin's community edition of *Trưa Nay Ăn Gì*. Original Git history, authorship, and community contributions remain attributed to their respective authors (transferred to `truanayangi-com` with Walter's authorization on 2026-09-10).

> Note on licensing: Public visibility of source code or third-party assets does not imply a blanket open-source license over assets whose upstream copyright or redistribution terms belong to third parties.

## Assets & Dependencies

- **Sound effects (`public/sounds/*.mp3`):** Referenced from [sourcesounds/csgo](https://github.com/sourcesounds/csgo). Copyright and ownership of game audio assets remain with Valve / respective rights holders.
- **Dish sprite atlases & brand assets (`public/food-*.webp`, `public/brand/*`):** Inherited from the upstream `truanayangi` community repository. Preserved strictly for static display in the upstream community app pattern.
- **Mậu A regional dish artwork (`public/dishes/*.webp`):** 10 AI-generated WebP images (`com-tho`, `banh-trang-cuon-thit-heo`, `com-rang`, `ca-song`, `lau-ca`, `de-nui`, `ga-doi`, `vit-tay-bac`, `lon-man`, `oc-met`) created with Nano Banana specifically for this static app.
- **UI icons (`lucide-react`):** [Lucide](https://lucide.dev/), ISC License.
- **Typography (`@fontsource/be-vietnam-pro`):** Bundled locally under the SIL Open Font License 1.1.
- **UI primitives (`@base-ui/react`, `tailwindcss`, `clsx`, `tailwind-merge`):** Bundled locally under their respective MIT licenses.

## Dining Listings (`src/lib/places.ts`)

Every listing remains flagged `verified: false` and cites only specific public listing URLs:
- **[A]** Ẩm Thực Bình Xuyên (`https://amthucbinhxuyen.com/post/tong-hop-8-quan-an-trua-tai-huyen-van-yen-yen-bai.p2343`)
- **[B]** TripMap — xã Mậu A (`https://tripmap.vn/food_top_rated_restaurants-lao_cai_xa_mau_a.html`)
- **[C]** Báo Lào Cai (`https://baolaocai.vn/danh-sach-nha-hang-thi-tran-mau-a-post541751.html`)
- **[D]** Cổng TTĐT tỉnh Lào Cai — xã Mậu A (`https://www.laocai.gov.vn/nha-hang-khach-san/cac-dich-vu-an-uong-tai-xa-mau-a-1530242`)
