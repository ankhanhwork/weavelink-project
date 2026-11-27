-- MFG-04 5.6.4 (owner decision 2026-11-25): wider logo colour limits and gradients, following public vendor practice.
-- Replaces the Dony reference limits; prices unchanged. Gradients on screen print (halftone) and embroidery
-- (colour-changing thread) are special techniques the workshop must confirm.
update app_private.print_methods set max_colors=8,gradient_support=true,notes='In lụa: tối đa 8 màu; chuyển màu bằng chấm tram (kỹ thuật đặc biệt, xưởng xác nhận); từ khoảng 50–100 áo.' where code='screen_print';
update app_private.print_methods set max_colors=5,multicolor_support=true,notes='In decal ép nhiệt: tối đa 5 lớp màu, không chuyển màu, khoảng 1–50 áo.' where code='vinyl';
update app_private.print_methods set gradient_support=true,notes='Thêu máy: tối đa 15 màu chỉ; chuyển màu bằng chỉ đổi màu (kỹ thuật đặc biệt, xưởng xác nhận); từ khoảng 10–20 áo.' where code='embroidery';
