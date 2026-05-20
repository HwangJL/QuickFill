# 通用型AI识别回填表单

一款基于Chrome扩展的智能表单填写工具，通过AI大模型识别图片和文本内容，自动提取关键信息并回填至网页表单。

## 功能特性

### 🎯 核心功能
- **图片识别**：上传清晰或模糊的图片，AI自动识别其中的文字和信息
- **文本识别**：粘贴文本内容，AI自动提取关键信息
- **智能匹配**：自动匹配识别内容与表单字段，支持语义相似匹配
- **批量回填**：支持批量信息回填至多个表单字段
- **预览修改**：回填前预览结果，支持手动修改

### 🔐 AI服务配置
- 支持多种AI服务提供商：
  - OpenAI (GPT-4 Vision)
  - Anthropic (Claude)
  - 百度文心一言
  - 腾讯混元
  - 阿里云通义千问
- API密钥本地加密存储（AES-256）
- 不会上传您的API密钥到任何服务器

### 📋 表单适配
- 自动扫描网页表单字段
- 支持多种表单元素：输入框、下拉框、复选框、单选框等
- 智能识别字段类型：文本、数字、日期、邮箱等
- 自动格式化数据（日期格式、金额格式等）

### 🛡️ 安全特性
- API密钥使用AES-256加密存储
- 图片和文本仅用于本次识别，不存储
- 不上传任何敏感数据到第三方服务器

## 安装步骤

### 1. 下载项目
```bash
git clone <repository-url>
cd ai-form-filler
```

### 2. 打开Chrome扩展页面
1. 打开Chrome浏览器
2. 访问 `chrome://extensions/`
3. 开启右上角的"开发者模式"

### 3. 加载扩展
1. 点击"加载已解压的扩展程序"
2. 选择项目中的 `ai-form-filler` 文件夹
3. 扩展图标将出现在Chrome工具栏

## 使用指南

### 1. 配置AI服务
1. 点击扩展图标打开主界面
2. 点击右上角⚙️设置按钮
3. 选择AI服务提供商
4. 输入您的API Key
5. 点击"测试连接"验证配置
6. 点击"保存配置"

### 2. 图片识别
1. 点击"图片识别"卡片
2. 拖拽或点击上传图片（支持JPG、PNG、GIF、PDF，≤10MB）
3. 可上传多张图片
4. 点击"开始识别"
5. 等待AI识别完成
6. 在预览页面核对结果
7. 点击"确认回填"

### 3. 文本识别
1. 点击"文本识别"卡片
2. 在文本框中粘贴内容
3. 点击"开始识别"
4. 等待AI识别完成
5. 在预览页面核对结果
6. 点击"确认回填"

## 项目结构

```
ai-form-filler/
├── manifest.json                 # Chrome扩展配置
├── popup/                       # 弹出界面
│   ├── popup.html              # 主界面HTML
│   ├── popup.css               # 样式文件
│   ├── popup.js                # 主逻辑
│   └── assets/                 # 静态资源
│       └── icons/              # 图标
├── content/                    # 内容脚本
│   ├── formScanner.js         # 表单扫描器
│   ├── formFiller.js          # 表单回填器
│   └── fieldMatcher.js        # 字段匹配器
├── background/                 # 后台脚本
│   └── background.js          # AI服务调用、配置管理等
└── README.md                   # 项目说明
```

## 技术栈

- **前端**：HTML5、CSS3、JavaScript (ES6+)
- **AI服务**：OpenAI GPT-4 Vision、Anthropic Claude 等
- **安全**：AES-256-GCM 加密
- **浏览器API**：Chrome Extension APIs

## 开发说明

### 环境要求
- Node.js 18+
- Chrome 88+ 或其他Chromium内核浏览器

### 本地开发
1. 修改代码后，在Chrome扩展页面点击🔄重新加载扩展
2. 使用Chrome DevTools调试弹出界面和后台脚本

### 测试
1. 打开任意包含表单的网页
2. 点击扩展图标
3. 上传图片或粘贴文本
4. 测试识别和回填功能

## 注意事项

### API密钥获取
- **OpenAI**：访问 https://platform.openai.com/api-keys
- **Anthropic**：访问 https://console.anthropic.com/settings/keys
- **百度**：访问 https://console.bce.baidu.com/
- **腾讯**：访问 https://console.cloud.tencent.com/
- **阿里**：访问 https://dashscope.console.aliyun.com/

### 使用限制
- 不同AI服务商有不同的调用限制和费用
- 建议先在测试环境验证功能
- 定期检查API使用情况和费用

### 安全建议
- 不要与他人共享您的API密钥
- 定期更换API密钥
- 启用AI服务商的安全设置（如IP白名单）

## 常见问题

### Q: 为什么识别结果不准确？
A: 可能是图片质量不高或文本内容复杂。可以尝试：
- 上传更高质量的图片
- 简化文本内容
- 手动在预览页面修改结果

### Q: 无法回填表单？
A: 可能是以下原因：
- 表单使用特殊框架或动态加载
- 字段名无法识别
- 页面安全限制

### Q: API调用失败？
A: 请检查：
- API密钥是否正确
- API密钥是否有足够额度
- 网络连接是否正常
- 是否启用了正确的API服务

## 更新日志

### v1.0.0 (2026-05-18)
- 初始版本发布
- 支持图片和文本识别
- 支持多种AI服务提供商
- 实现表单自动扫描和回填
- 实现语义匹配功能

## License

MIT License

## 联系方式

如有问题或建议，请提交Issue或Pull Request。
