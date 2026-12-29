---
title: 力扣 100 - 移除元素
date: 2026-12-18 10:56:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给你一个数组 nums 和一个值 val，你需要 原地 移除所有数值等于 val 的元素。元素的顺序可能发生改变。然后返回 nums 中与 val 不同的元素的数量。
>
> 假设 nums 中不等于 val 的元素数量为 k，要通过此题，您需要执行以下操作：
>
> 更改 nums 数组，使 nums 的前 k 个元素包含不等于 val 的元素。nums 的其余元素和 nums 的大小并不重要。
> 返回 k。


自定义判题：

判题程序将使用以下代码测试你的解答：
```
int[] nums = [...]; // 输入数组
int val = ...; // 要移除的值
int[] expectedNums = [...];
// 长度正确的预期答案。
// 它以不等于 val 的值排序。

int k = removeElement(nums, val); // 调用你的实现

assert k == expectedNums.length;
sort(nums, 0, k); // 排序 nums 的前 k 个元素
for (int i = 0; i < k; i++) {
    assert nums[i] == expectedNums[i];
}
```

如果所有断言都通过，那么你的解答将被 接受。


```
示例 1：

输入：nums = [3,2,2,3], val = 3
输出：2, nums = [2,2,_,_]
解释：你的函数应该返回 k = 2, 并且 nums 中的前两个元素均为 2。
你在返回的 k 个元素之外留下了什么并不重要（因此它们并不计入评测）。

示例 2：
输入：nums = [0,1,2,2,3,0,4,2], val = 2
输出：5, nums = [0,1,4,0,3,_,_,_]
解释：你的函数应该返回 k = 5，并且 nums 中的前五个元素为 0,0,1,3,4。
注意这五个元素可以任意顺序返回。
你在返回的 k 个元素之外留下了什么并不重要（因此它们并不计入评测）。
```


```php
class Solution {

    /**
     * @param Integer[] $nums
     * @param Integer $val
     * @return Integer
     */
    function removeElement(&$nums, $val) {
        $len = count($nums);
        $slow = 0;
        for ($i = 0; $i < $len; $i++) {
            if($nums[$i] != $val){
                $nums[$slow] = $nums[$i];
                $slow++;
            }
        }
        return $slow;
    }
}
```

这一题跟上一道差不多，又让我产生了自己有脑子的错觉。
