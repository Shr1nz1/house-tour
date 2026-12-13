# 现代奶油风 · 餐厅与主卧

V9 是一份两室样板。页面入口在 `../../v9/index.html`，不修改 V8 的全屋文件。四张概念图使用对话内置的图像工具生成。晨光以 V8 同机位为参照，暮色以晨光版本为参照。两组视图仅供风格比较。漫游由程序直接创建，布置、折痕和亮度与静帧会有差别。现有图纸和 2.70 米假设层高用于空间示意。

- `rooms.js` 按米建模，包含墙体、木作、门、灯具、餐具、曲面织物、软装和光照贴图坐标。
- `light.js` 处理织物、木纹、瓷器、五金、灯光、纱帘及晨昏切换。
- `path.js` 与 `tour.js` 处理移动、碰撞、俯视和开门往返。
- `gallery.js` 处理分享、下载、晨昏切换、放大和 V8 对比。
- 仅主卧门可通行。隔断柜旁是次卧门，在此两室展示中保持关闭。玄关方向只展示局部。完整七个空间请从 V8 全屋进入。

在仓库根目录运行以下命令即可测试并更新页面。现有光照贴图随网页提供。只改变界面时可跳过光照计算。

```sh
npm ci
node --test src/v9/*.test.mjs tests/*.test.mjs
node src/v9/build.mjs
node src/v9/offline.mjs /tmp/two-room-tour.html
```

调整静态几何或灯光时，先重新导出光照贴图。编译器需支持 C++20，输出编码使用 cwebp。临时文件存放在独立目录中。

```sh
scratch=$(mktemp -d)
node src/v9/prepare.mjs "$scratch/mesh.bin"
clang++ -std=c++20 -O3 -ffast-math src/v9/bake.cpp -o "$scratch/bake"
"$scratch/bake" "$scratch/mesh.bin" "$scratch/light.ppm" 10
cwebp -quiet -q 99 -m 6 -sharp_yuv "$scratch/light.ppm" -o v9/tex/light.webp
node src/v9/build.mjs
```

房间与家具为新建几何，使用 Three.js，许可见 [MIT](../../v9/three-license.txt)。地板与饰面沿用 Poly Haven 的 oak_wood_planks、oak_veneer_03，织物沿用 ambientCG 的 Fabric036 与 Fabric082A 相关纹理，均为 CC0。参见[既有素材记录](../../来源与许可/本次使用素材.txt)。
