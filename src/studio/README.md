# 一宅三色

网页在 [studio](../../studio/)。三个配色方案分别是 A 奶油原木、B 胡桃中古、C 雾蓝现代。数字 1 和 2 代表两版布置。访问示例为 `?v=A1&mode=compare&room=left&with=C2&split=50` 和 `?v=B2&mode=walk&room=social&top=1`。每种风格有九张 AI 概念图，左右卧、客餐厨、入户、卫生间、阳台按房间切换。右卧、入户和阳台为两版共用。意见只写入当前浏览器，复制后的链接不包含草稿。

三维模型以米为单位，平面依据两份家具布置图独立搭建，供讨论家具位置和房间关系使用。层高暂设为 2.70 米，床垫长度暂设为 2 米，门窗高度、收纳细部、灯具及材质为提案。工程图与现场尺寸需另行复核。三种配色共用各布局的光照贴图，随时可更换。网页封面取自奶油原木的第一版客餐厨。木纹沿用 Poly Haven 的 oak_wood_planks 和 oak_veneer_03，织物沿用 ambientCG Fabric036、Fabric082A，均采用 CC0。Three.js 许可见 [MIT](../../studio/three-license.txt)。

在仓库根目录安装依赖后构建并检查页面。修改几何后须重新导出两张光照贴图，并更新测试中的三角形数量。只改界面或配色时可直接运行前三条命令。

```sh
node src/studio/build.mjs
node --test src/studio/checks.test.mjs
node src/studio/offline.mjs /tmp/apartment.html

scratch=$(mktemp -d)
clang++ -std=c++20 -O3 -ffast-math src/studio/bake.cpp -o "$scratch/bake"
for i in 0 1
do
  node src/studio/prepare.mjs "$scratch/model$i.bin" "$i"
  "$scratch/bake" "$scratch/model$i.bin" "$scratch/light$i.ppm" 5
  cwebp -q 98 -m 5 -sharp_yuv "$scratch/light$i.ppm" -o "studio/tex/light$i.webp"
done
```
