# 家的样子 · 七个空间

入口在 `../../v9/index.html`。V9 画廊有餐厅、主卧、次卧、阳台、玄关、厨房和卫生间的晨光与暮色图，共 14 张 AI 效果示意。晨光以对应的 V8 房间为参考，暮色以晨光为参考。比较图可能存在机位差异。室外景观为生成的示意背景。静帧中的比例、陈设、门窗和朝向可能有所变化。

三维漫游按平面布置图另行建模，七个空间均有两个视角。左上角可直接跳转，底部可选相邻空间。主卧和次卧使用向内开的平开门，卫生间沿走道侧推拉。打开门后，可以点绿色箭头穿过门洞。玄关、厨房及阳台经开放通道到达。访问参数如 `?walk=1&room=second&time=night` 可直达次卧暮色漫游。V8 全景入口仍可访问。

模型以米为单位，层高暂按 2.70 米。平面控制外廓为 6.90 × 10.28 米，户型有凹凸。玄关柜深 0.30 米，柜面至对墙 1.00 米。门洞依据布置图墙线估读，套线、推拉门、把手和台面挂件会减少局部净空。实际家具、安装条件、拆改和各项尺寸需现场核实。仅用于方案展示。

- `rooms.js` 定义几何、家具、灯具、织物和两组机位。
- `light.js` 处理材料、环境、实时镜面和晨昏切换。
- `path.js` 和 `tour.js` 处理移动、门扇碰撞、俯视和导览。
- `gallery.js` 处理分享、下载、晨昏切换、放大和 V8 对比。

在仓库根目录运行以下命令即可测试并更新页面。现有光照贴图随网页提供。只改变界面时可跳过光照计算。

```sh
npm ci
node --test src/v9/*.test.mjs tests/*.test.mjs
node src/v9/build.mjs
node src/v9/offline.mjs /tmp/seven-room-tour.html
```

调整静态几何或灯光时，先重新导出光照贴图。编译器需支持 C++20，输出编码使用 cwebp。临时文件存放在独立目录中。

```sh
scratch=$(mktemp -d)
node src/v9/prepare.mjs "$scratch/mesh.bin"
clang++ -std=c++20 -O3 -ffast-math src/v9/bake.cpp -o "$scratch/bake"
"$scratch/bake" "$scratch/mesh.bin" "$scratch/light.ppm" 6
cwebp -quiet -q 99 -m 6 -sharp_yuv "$scratch/light.ppm" -o v9/tex/all-light.webp
node src/v9/build.mjs
```

房间与家具为新建几何，使用 Three.js，许可见 [MIT](../../v9/three-license.txt)。地板与饰面沿用 Poly Haven 的 oak_wood_planks、oak_veneer_03，织物沿用 ambientCG 的 Fabric036 与 Fabric082A 相关纹理，均为 CC0。参见[既有素材记录](../../来源与许可/本次使用素材.txt)。
