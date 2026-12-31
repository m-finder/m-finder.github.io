---
title: 项目
date: 2026-10-29 12:00:00
layout: page
comments: false
---

## FancyTool

FancyTool 是一款使用 Swift 原生开发的 macOS 菜单栏工具，资源占用极低。

功能包含:
* 动态图标
* 炫彩签名
* 屏幕圆角
* 剪切面板
* 截图工具
* 只在 macOS 17 以下提供的菜单折叠。

项目源于我喜欢花里胡哨，但又不想同时启动太多小软件，所以自己搓了一个能满足我癖好的 App。

![历史截图，当前效果更骚气](/images/FancyTool/menu.png)

- [下载 FancyTool（GitHub Releases）](https://github.com/m-finder/FancyTool/releases)
- {% post_link 2025-08-25-fancy-tool '项目介绍与下载' %}
- {% post_link 2025-09-12-fancy-tool '更新记录与性能优化' %}

## Giorgio Workbench
![Workbench](/images/kanban-en.png)
一个低占用的跨平台工作台软件，包含 TODO、画板、思维导图和 Markdown 编辑器。

文件存储于本地，唯一联网内容为每日一次的版本检查。

从个人工作习惯中提取，不一定适合所有人，但如果感兴趣，可以尝试一下。

[下载 Workbench（GitHub Releases）](https://github.com/m-finder/giorgio-workbench/releases)

## Giorgio Hexo

Giorgio Hexo 是一款 Hexo 博客桌面编辑器，支持 macOS、Windows 和 Linux。

打开本地博客目录，就能管理文章和草稿、用 Markdown 写作，还能直接在编辑器里预览文章套用博客主题后的效果。

![Giorgio Hexo 文章编辑界面](/images/giorgio-hexo.jpg)

- [下载 Giorgio Hexo（GitHub Releases）](https://github.com/m-finder/giorgio-hexo/releases)
- [源码与使用说明](https://github.com/m-finder/giorgio-hexo)

## Giorgio IM

Giorgio IM 是一套 Vue 3 + TypeScript 即时通讯组件及 Laravel 实时通讯方案。
> 另有 React 方案也已上线，欢迎体验。

支持联系人、好友、群聊、AI 对话和客服模式；
Laravel 后端处理消息、认证和管理接口，底层 WebSocket 服务负责推送及断线补收。
在线 demo 使用模拟消息，完整链路可按后端仓库说明在本地运行。

![Giorgio IM](/images/giorgio-im.png)

- [在线演示](http://im.m-finder.top/)
- [前端组件：Giorgio IM](https://github.com/m-finder/giorgio-im)
- [Laravel 后端：Giorgio IM Socket](https://github.com/m-finder/giorgio-im-socket)
- [WebSocket 服务：Giorgio Socket](https://github.com/m-finder/giorgio-socket)

## easy-verify-dy

easy-verify-dy 是面向 Laravel 项目的抖音团购核销接口模块，通过 Composer 安装，方便在业务系统中接入抖音团购相关功能。

模块涵盖 client-token 获取、二维码短链解析、验券准备、验券与撤销核销，支持券状态批量查询、订单查询和门店信息查询，也包含售后单查询、退款申请及审批等接口。

适合需要接入抖音团购券核销和售后流程的项目，仓库内提供了配置方式与各接口的调用示例，便于查阅和集成。

如需订制开发或拓展其他平台，可联系 [ email ](mailto:yf-wu@qq.com)

- [源码与使用说明（GitHub）](https://github.com/m-finder/easy-verify-dy)
