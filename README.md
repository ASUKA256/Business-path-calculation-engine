# 蓉微智芯商业可行性决策平台

纯前端静态网站，无后端、无数据库、无外部依赖。所有计算均在浏览器本地完成，适合直接部署到 Vercel、GitHub Pages 或本地离线演示。

## 文件

- `index.html`：页面结构
- `styles.css`：视觉样式与响应式布局
- `data.js`：经营情景、参数、客户评分与公开来源
- `engine.js`：统一计算引擎
- `app.js`：交互、保存、导入导出与页面渲染
- `vercel.json`：Vercel 静态部署配置

## 本地运行

直接双击 `index.html` 可运行。为避免部分浏览器对本地文件的限制，也可在文件夹内运行：

```bash
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

## Vercel 部署

### 直接上传

1. 登录 Vercel。
2. 新建项目或使用 Vercel Drop。
3. 上传本文件夹。
4. 无需填写构建命令，直接部署。

### GitHub 连接

1. 将本文件夹内容放入 GitHub 仓库根目录。
2. 在 Vercel 导入仓库。
3. Framework Preset 选择 `Other`。
4. Build Command 留空，Output Directory 留空。
5. 点击 Deploy。

## 数据口径

- 默认经营结果与当前商业测算台账的 A2、B2、C2、C3 情景一致。
- “目标毛利口径”按目标毛利率推算直接成本。
- “实际成本口径”按录入单位成本计算毛利润。
- 经营费用、产能和现金流默认关闭，启用后均属于情景测算。
- 客户年度成本暂不包含可选模型包费用，与当前 Excel 口径一致。
