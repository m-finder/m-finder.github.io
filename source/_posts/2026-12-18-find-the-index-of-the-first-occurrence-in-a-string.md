---
title: 力扣 100 - 找出字符串中第一个匹配项的下标
date: 2026-12-18 16:16:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给你两个字符串 haystack 和 needle ，请你在 haystack 字符串中找出 needle 字符串的第一个匹配项的下标（下标从 0 开始）。
> 如果 needle 不是 haystack 的一部分，则返回  -1 。



```
示例 1：

输入：haystack = "sadbutsad", needle = "sad"
输出：0
解释："sad" 在下标 0 和 6 处匹配。
第一个匹配项的下标是 0 ，所以返回 0 。

示例 2：
输入：haystack = "leetcode", needle = "leeto"
输出：-1
解释："leeto" 没有在 "leetcode" 中出现，所以返回 -1 。
```


```php
class Solution {

    /**
     * @param String $haystack
     * @param String $needle
     * @return Integer
     */
    function strStr($haystack, $needle) {
        $n = strlen($haystack);
        $m = strlen($needle);

        for ($i = 0; $i <= $n - $m; $i++) {
            $j = 0;
            while ($j < $m && $haystack[$i + $j] === $needle[$j]) {
                $j++;
            }
            if ($j === $m) {
                return $i;
            }
        }
        return -1;
    }
}
```

看评论区都在说`KMP`，即`字符串模式匹配算法`。还是等我长出脑子再研究吧。
