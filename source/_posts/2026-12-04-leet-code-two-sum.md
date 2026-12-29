---
title: 力扣 100 - 两数之和
date: 2026-12-04 11:29:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

在此之前最算法毫无兴趣，在阿龙的劝说下打开了力扣的网站。

emmm……有点意思。


> 题目：给定一个整数数组 nums 和一个整数目标值 target，请你在该数组中找出和为目标值target 的那两个整数，并返回它们的数组下标。
>
>你可以假设每种输入只会对应一个答案，并且你不能使用两次相同的元素。
>
>你可以按任意顺序返回答案。

```
示例 1：
输入：
$nums = [2, 7, 11, 15];
$target = 9;

输出：[0,1]
解释：因为 nums[0] + nums[1] == 9 ，返回 [0, 1] 。

示例 2：
输入：
$nums = [3, 2, 4];
$target = 6;

输出：[1,2]

示例 3：
输入：
$nums = [3, 3];
$target = 6;

输出：[0,1]
```

看到题目，我的第一反应是遍历一下计算就行了呗，然后代码不出意外的出了意外。

再仔细看看，我好像无视了 `不能使用两次相同的元素` 这个条件，也没有 get 到这个题目的精髓。

然后发动我生锈的脑瓜，想出了两次遍历的方法：

```php
class Solution {

    /**
     * @param Integer[] $nums
     * @param Integer $target
     * @return Integer[]
     */
    function twoSum($nums, $target) {
        $len = count($nums);
        
        for($i = 0; $i < $len; $i ++ ){
            for($j = $i + 1; $j < $len; $j ++){
                if($nums[$i] + $nums[$j] == $target){
                    return [$i, $j];
                }
            }
        }
    }
}
```

点击运行，成功。

点开评论区，都在说什么暴力和哈希，那我这应该属于暴力枚举，算是最 low 的算法了。

蹲了几个大佬解读后，我尝试写了个新算法：
```php
class Solution {

    /**
     * @param Integer[] $nums
     * @param Integer $target
     * @return Integer[]
     */
    function twoSum($nums, $target) {
        $map = [];
        foreach($nums as $k => $v){
            $d = $target - $v;
            if(isset($map[$d])){
                return [$map[$d], $k];
            }
            $map[$v] = $k;
        }
    }
}
```

这次舒服了，还有没有更优算法？等我再研究下。

> ps: 我好像更喜欢 `foreach` 而不是 `for`
