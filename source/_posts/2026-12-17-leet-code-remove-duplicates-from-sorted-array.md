---
title: 力扣 100 - 删除有序数组中的重复项
date: 2026-12-17 10:56:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给定一个按 非递减顺序 排列的整数数组 nums。设 k 为 nums 中不同元素的数量。
>
> 你的任务是：
>
> 原地 修改 nums，使其前 k 个元素按照排序顺序包含每个不同的值，且每个值恰好出现一次。
> 返回 k。
> 只会检查 nums 的前 k 个元素。剩余元素可以是任意值，并且你不需要改变数组的长度。


自定义判题：

判题程序将使用以下代码测试你的解答：
```
int[] nums = [...]; // 输入数组
int[] expectedNums = [...]; // 长度正确的预期答案

int k = removeDuplicates(nums); // 调用你的实现

assert k == expectedNums.length;
for (int i = 0; i < k; i++) {
    assert nums[i] == expectedNums[i];
}
```

如果所有断言都通过，那么你的解答将被 接受。


```
示例 1：
输入：
$nums = [1, 1, 2];
输出：2, nums = [1,2,_]
解释：你的函数应该返回 k = 2，并且 nums 的前两个元素分别为 1 和 2。
返回的 k 之后的元素是什么并不重要（因此用下划线表示）。

示例 2：
输入：
$nums = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4];
输出：5, nums = [0,1,2,3,4,_,_,_,_,_]
解释：你的函数应该返回 k = 5，并且 nums 的前五个元素分别为 0、1、2、3 和 4。
返回的 k 之后的元素是什么并不重要（因此用下划线表示）。
```


```php
class Solution {

    /**
     * @param Integer[] $nums
     * @return Integer
     */
    function removeDuplicates(&$nums) {
        $len = count($nums);
        $slow = 0;
        for ($fast = 1; $fast < $len; $fast++) {
            if ($nums[$fast] !== $nums[$slow]) {
                $slow++;
                $nums[$slow] = $nums[$fast];
            }
        }
        return $slow+1;
    }
}
```

我承认了，我没有脑子。
