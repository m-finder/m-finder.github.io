---
title: 力扣 100 - 合并两个有序链表
date: 2026-12-15 10:19:00
tags:
- 码不能停
- 力扣
categories:
- [码不能停]
- [力扣]
---

> 给定两个已排序链表的头节点 list1 和 list2。
>
> 将这两个链表合并为一个 有序链表。合并后的链表必须包含原来两个链表的所有节点，并通过重新调整节点之间的链接，使节点值按照非递减顺序排列。
>
> 返回 合并后链表的头节点。


```
示例 1：
输入：l1 = [1,2,4], l2 = [1,3,4]
输出：[1,1,2,3,4,4]

示例 2：
输入：l1 = [], l2 = []
输出：[]

示例 3：
输入：l1 = [], l2 = [0]
输出：[0]
```

得记住链表题跟递归的关系。

```php
/**
 * Definition for a singly-linked list.
 * class ListNode {
 *     public $val = 0;
 *     public $next = null;
 *     function __construct($val = 0, $next = null) {
 *         $this->val = $val;
 *         $this->next = $next;
 *     }
 * }
 */
class Solution {

    /**
     * @param ListNode $list1
     * @param ListNode $list2
     * @return ListNode
     */
    function mergeTwoLists($list1, $list2) {
        if(empty($list1)) return $list2;
        if(empty($list2)) return $list1;

        if($list1->val < $list2->val){
            $list1->next = $this->mergeTwoLists($list1->next, $list2);
            return $list1;
        }else{
            $list2->next = $this->mergeTwoLists($list1, $list2->next);
            return $list2;
        }
    }
}
```

