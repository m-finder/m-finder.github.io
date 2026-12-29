---
title: 力扣 100 - 搜索插入位置
date: 2026-12-28 11:56:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给定一个排序数组和一个目标值，在数组中找到目标值，并返回其索引。如果目标值不存在于数组中，返回它将会被按顺序插入的位置。
>
> 请必须使用时间复杂度为 `O(log n)` 的算法。


```
示例 1:
输入:
$nums = [1, 3, 5, 6];
$target = 5;
输出: 2

示例 2:
输入:
$nums = [1, 3, 5, 6];
$target = 2;
输出: 1

示例 3:
输入:
$nums = [1, 3, 5, 6];
$target = 7;
输出: 4
```


```php
class Solution {

    /**
     * @param Integer[] $nums
     * @param Integer $target
     * @return Integer
     */
    function searchInsert($nums, $target) {
        $len = count($nums);
        for ($i = 0; $i< $len; $i++){
           if($nums[$i] >= $target){
               return $i;
           }
        }
        return $len;
    }
}
```

相对简单，再次让我产生了自己有脑子的错觉。
