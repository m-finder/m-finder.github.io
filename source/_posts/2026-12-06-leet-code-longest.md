---
title: 力扣 100 - 最长连续序列
date: 2026-12-05 11:29:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 请你设计并实现时间复杂度为 O(n) 的算法解决此问题。

```
示例 1：
输入：nums = [100,4,200,1,3,2]
输出：4
解释：最长数字连续序列是 [1, 2, 3, 4]。它的长度为 4。

示例 2：
输入：nums = [0,3,7,2,5,8,4,6,0,1]
输出：9

示例 3：
输入：nums = [1,0,1,2]
输出：3
```

看到题目我反手就是一个 sort，然后就炸了。

他喵的只能 O(n)，这……头好疼，要长脑子了。

```php
function longestConsecutive($nums) {
    $len = 0;
    $map = [];
    foreach ($nums as $val) {
        $map[$val] = true;
    }

    foreach ($map as $k => $v) {
        // 不存在更小，当作起点
        if (!isset($map[$k - 1])) {
            
            // 以当前为基点，查找右侧边界
            $count = 1;
            $current = $k + 1;

            while (isset($map[$current])) {
                $current++;
                $count++;
            }
            $len = max($len, $count);
        }
    }
    return $len;
}
```
