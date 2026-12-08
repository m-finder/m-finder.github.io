---
title: Laravel for Go
date: 2026-12-04 08:45:00
tags:
- 码不能停
categories:
- 码不能停
---
# 

![Laravel for go](/images/laravel-for-go.jpg)

一觉睡醒，泰勒大佬又整了个大的，一口气发布了 `Laravel for Rust` 和  `Larave for Go`。

那咋办呢？ 大佬不都已经指明方向了吗。

且容我学习一下。

#### 安装

开始之前，先确认一下 laravel 安装器是否满足条件
```
laravel --version
Laravel CLI 0.4.2
```

> 只有带 `CLI` 的版本才是可以安装的，不满足条件就安装或者更新一下


新建项目的命令也很简单：
```shell
laravel new laravel-go --go
```

该说不说，命令行的渐变色 logo 挺骚气。

![Laravel for go](/images/laravel-go-install.png)
耐心等待一会儿，安装完了。


#### 配置

框架默认使用 `postgres`， 我这儿现在没装，想用 `mysql` 或者 `sqlite` 轻装上阵，看了下文档，在 `bootstrap/app.go` 里替换驱动，然后重新 `go mod tidy`。

执行完成后，在命令行执行:  `laravel dev`，不要直接运行 `GoLand`，会看到空白页，因为前端没有编译， 而 `laravel dev` 是做了绑定的。

而且我在运行过程中，出现前端包有冲突，删掉并清除缓存后重新安装才能正常运行。

![运行成功](/images/laravel-go-result.png)

#### 修改初体验

1. 打开路由文件，复制并修改一行:
```
route.Get("/test", welcome.Test)
```

再进入 `welcome` 文件，增加 `Test` 方法：
```
func Test(r *web.Request) *web.Response {
	return web.Text("Hello World")
}
```

请求 `/test`，可以看到页面内容变成了 `Hello World`;

2. 再新建一个路由：
```
route.Get("/json/{name}", welcome.Json)
```
添加 `Json` 方法：
```
// Res json 结构体
type Res struct {
	Status  string `json:"status"`
	Version string `json:"version"`
	Name    string `json:"name"`
}

func Json(r *web.Request) *web.Response {
	name := r.PathValue("name")
	return web.JSON(Res{Status: "ok", Version: "1.0.0", Name: name})
}
```

请求 `/json/wu`， 可以看到页面变成了 `{"status":"ok","version":"1.0.0","name":"wu"}`

挖坑中，待完善……

