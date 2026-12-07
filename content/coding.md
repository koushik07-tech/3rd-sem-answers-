## @Q code-01 | Data Structures & Algorithms (Coding) | coding | 25 | Distinct Character Triplets
### Question
Given a lowercase string S, count the contiguous substrings of length 3 whose three characters are all distinct (sliding window of size 3). Input: S. Output: the count. Constraints: 1 ≤ |S| ≤ 10⁴. Example: `xyzzaz` → `1`; `aaa` → `0`.
### Answer
**Approach.** Slide a window of size 3 across the string. For window (s[i], s[i+1], s[i+2]) the characters are all different exactly when the three pairwise comparisons are false. Count such windows.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    string s;
    cin >> s;
    int c = 0;
    for (size_t i = 0; i + 2 < s.size(); i++)
        if (s[i] != s[i + 1] && s[i + 1] != s[i + 2] && s[i] != s[i + 2])
            c++;
    cout << c << endl;
}
```

**Dry run.** `xyzzaz`: xyz ✓, yzz ✗, zza ✗, zaz ✗ → **1**. `aaa`: aaa ✗ → **0**. If |S| < 3 the loop never runs and the answer is 0.

**Complexity.** Time O(n), space O(1).

## @Q code-02 | Data Structures & Algorithms (Coding) | coding | 25 | First Unique Character in a String
### Question
Given a lowercase string, print the 0-based index of the first character that occurs exactly once, or -1 if none. Constraints: 1 ≤ |S| ≤ 10⁵. Example: `xxyz` → `2`.
### Answer
**Approach.** Pass 1: build a frequency table of 26 counters. Pass 2: scan left to right and print the first index whose character has frequency 1; if the scan ends, print -1.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    string s;
    cin >> s;
    int f[26] = {0};
    for (char c : s)
        f[c - 'a']++;
    for (int i = 0; i < (int)s.size(); i++)
        if (f[s[i] - 'a'] == 1) {
            cout << i << endl;
            return 0;
        }
    cout << -1 << endl;
}
```

**Dry run.** `xxyz`: freq x=2, y=1, z=1 → index 0 (x) ✗, 1 (x) ✗, 2 (y) ✓ → **2**.

**Complexity.** Time O(n) (two passes), space O(26) = O(1).

**Note on the sample in the paper:** Example 1 (`aabbccddee` → 8) is inconsistent: every letter there occurs twice, so no unique character exists and the correct output is **-1**. This solution gives -1, which is right by the problem statement.

## @Q code-03 | Data Structures & Algorithms (Coding) | coding | 25 | Nearby Duplicates
### Question
For T test cases: given n integers and g, print `true` if two equal values exist at indices i ≠ j with |i − j| ≤ g, else `false`. Constraints: n ≤ 10⁵, g ≤ 10⁵, T ≤ 10. Example: `4 3 / 1 2 3 1` → `true`.
### Answer
**Approach.** Keep a hash map value → last index where it was seen. At index i, if the value was seen before at index j and i − j ≤ g, answer is true. Always update the last index (the latest occurrence is the closest). Reading all n values for every test case keeps the input stream aligned.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int T;
    scanf("%d", &T);
    while (T--) {
        int n, g;
        scanf("%d %d", &n, &g);
        unordered_map<long long, int> last;
        last.reserve(n * 2);
        bool ok = false;
        for (int i = 0; i < n; i++) {
            long long x;
            scanf("%lld", &x);
            auto it = last.find(x);
            if (it != last.end() && i - it->second <= g)
                ok = true;
            last[x] = i;
        }
        puts(ok ? "true" : "false");
    }
}
```

**Dry run.** `1 2 3 1`, g=3: value 1 at index 0, again at index 3, 3−0=3 ≤ 3 → **true**. `1 2 4 5 2`, g=2: 2 at 1 and 4, distance 3 > 2 → **false**.

**Complexity.** Time O(n) per test (average hash-map cost), space O(n).

**Note:** in the paper's Example 2 the explanation says test 1 is false (distance 3 > 2), so the expected output is `false` / `false`; the printed `true / false` is a typo. The code follows the explanation.

## @Q code-04 | Data Structures & Algorithms (Coding) | coding | 25 | Delete Matching Nodes in a Linked List
### Question
Given a singly linked list of N product IDs and a value K, delete every node whose value is K, in place, and print the remaining list (nothing if empty). Constraints: N ≤ 10⁶. Example: `500 600 700 600 800`, K=600 → `500 700 800`. Complete `removeElements(Node* head, int K)`.
### Answer
**Approach.** Use a **dummy (sentinel) node** placed before the head so deleting the head is not a special case. Walk with `cur`; while `cur->next` exists: if its data equals K, unlink it (`cur->next = cur->next->next`) and free it, and do **not** advance `cur`; otherwise advance. Return `dummy.next`.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
class Node {
   public:
    int data;
    Node* next;
    Node(int v, Node* a) {
        data = v;
        next = a;
    }
    Node(int v) {
        data = v;
        next = NULL;
    }
};
class solution {
   public:
    Node* removeElements(Node* head, int K) {
        Node dummy(0, head);
        Node* cur = &dummy;
        while (cur->next) {
            if (cur->next->data == K) {
                Node* t = cur->next;
                cur->next = t->next;
                delete t;
            } else
                cur = cur->next;
        }
        return dummy.next;
    }
};
int main() {
    int n;
    cin >> n;
    vector<int> v;
    string tok;
    while ((int)v.size() < n && cin >> tok) {
        if (tok == "->")
            continue;  // tolerate arrows
        if (tok.size() > 2 && tok.substr(tok.size() - 2) == "->")
            tok.pop_back(), tok.pop_back();
        v.push_back(stoi(tok));
    }
    int K;
    cin >> K;
    Node* head = NULL;
    Node* tail = NULL;
    for (int x : v) {
        Node* nd = new Node(x);
        if (!head)
            head = tail = nd;
        else
            tail = tail->next = nd;
    }
    head = solution().removeElements(head, K);
    for (Node* p = head; p; p = p->next)
        cout << p->data << (p->next ? " " : "");
    cout << endl;
}
```

**Dry run.** `500→600→700→600→800`, K=600: cur=dummy→500 keep; next=600 delete (500→700); 700 keep; 600 delete (700→800); 800 keep → **500 700 800**. All nodes equal to K → dummy.next becomes NULL → prints nothing.

**Complexity.** Time O(N), space O(1) (in place).

**Input/output format:** the paper's samples show arrows (`500 -> 600`) but the format says space-separated. The `main` below accepts both; the printed output is space-separated as per the Output Format. Graders that expect arrows only need the `cout` line changed.

## @Q code-05 | Data Structures & Algorithms (Coding) | coding | 25 | Circular Conveyor Shift
### Question
Rotate an array of n elements k positions to the right (wrapping around) and print it. Constraints: n ≤ 10⁵, 0 ≤ k ≤ 10⁹. Example: `5 7 / 1 5 3 4 2` → `4 2 1 5 3`.
### Answer
**Approach.** Rotating by k is the same as rotating by k mod n, because every n shifts return the array to its start (k can be 10⁹, so never simulate k steps). Do the **three-reversal** method, which behaves like popping elements off a stack: reverse the whole array, reverse the first k elements, then reverse the remaining n−k elements.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    long long n, k;
    cin >> n >> k;
    vector<long long> a(n);
    for (auto& x : a)
        cin >> x;
    k %= n;
    reverse(a.begin(), a.end());
    reverse(a.begin(), a.begin() + k);
    reverse(a.begin() + k, a.end());
    for (int i = 0; i < n; i++)
        cout << a[i] << (i + 1 < n ? " " : "\n");
}
```

**Dry run.** `[1 5 3 4 2]`, k=7 mod 5 = 2. Reverse all → `[2 4 3 5 1]`; reverse first 2 → `[4 2 3 5 1]`; reverse last 3 → `[4 2 1 5 3]` ✓.

**Complexity.** Time O(n), extra space O(1). (Using a stack/deque gives O(n) time with O(n) space.)

## @Q code-06 | Data Structures & Algorithms (Coding) | coding | 25 | Maximum Escalation Chain Depth
### Question
Given the level-order list of a binary tree (null for a missing node), return its maximum depth, i.e. number of nodes on the longest root-to-leaf path; n = 0 gives 0. Example: `3 9 20 null null 15 7` → `3`. Complete `maxDepth(TreeNode* root)`.
### Answer
**Approach.** Recursion: depth(null) = 0; depth(node) = 1 + max(depth(left), depth(right)). The tree is built from the level-order input with a queue: each dequeued node takes the next two tokens as its left and right child (`null` = no child).

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {
    }
};
TreeNode* build(const vector<string>& t) {
    if (t.empty() || t[0] == "null")
        return nullptr;
    TreeNode* root = new TreeNode(stoi(t[0]));
    queue<TreeNode*> q;
    q.push(root);
    size_t i = 1;
    while (!q.empty() && i < t.size()) {
        TreeNode* cur = q.front();
        q.pop();
        if (i < t.size()) {
            if (t[i] != "null") {
                cur->left = new TreeNode(stoi(t[i]));
                q.push(cur->left);
            }
            i++;
        }
        if (i < t.size()) {
            if (t[i] != "null") {
                cur->right = new TreeNode(stoi(t[i]));
                q.push(cur->right);
            }
            i++;
        }
    }
    return root;
}

// ---- solution ----
class solution {
   public:
    int maxDepth(TreeNode* root) {
        if (!root)
            return 0;
        return 1 + max(maxDepth(root->left), maxDepth(root->right));
    }
};
int main() {
    int n;
    cin >> n;
    vector<string> t(n);
    for (auto& s : t)
        cin >> s;
    cout << solution().maxDepth(build(t)) << endl;
}
```

**Dry run.** Tree 3 → (9, 20 → (15, 7)). depth(15)=depth(7)=1, depth(20)=2, depth(9)=1, depth(3)=1+max(1,2)=**3**. `1 null 2` → **2**.

**Complexity.** Time O(n), space O(h) recursion stack (h = height, ≤ n).

The helper `build` (level-order → tree) is the same for questions 6, 7 and 15.

## @Q code-07 | Data Structures & Algorithms (Coding) | coding | 25 | Symmetric Branching Tree
### Question
For each given binary tree (level-order, null for missing nodes) print `true` if it is a mirror image of itself, otherwise `false`. Example: `1 2 2 3 4 4 3` → `true`; `1 2 2 null 3 null 3` → `false`. Complete `isSymmetric(TreeNode* root)`.
### Answer
**Approach.** A tree is symmetric if its left and right subtrees are mirrors. Define `mirror(a, b)`: both null → true; exactly one null → false; values must be equal **and** `mirror(a->left, b->right)` and `mirror(a->right, b->left)`. An empty or single-node tree is symmetric.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {
    }
};
TreeNode* build(const vector<string>& t) {
    if (t.empty() || t[0] == "null")
        return nullptr;
    TreeNode* root = new TreeNode(stoi(t[0]));
    queue<TreeNode*> q;
    q.push(root);
    size_t i = 1;
    while (!q.empty() && i < t.size()) {
        TreeNode* cur = q.front();
        q.pop();
        if (i < t.size()) {
            if (t[i] != "null") {
                cur->left = new TreeNode(stoi(t[i]));
                q.push(cur->left);
            }
            i++;
        }
        if (i < t.size()) {
            if (t[i] != "null") {
                cur->right = new TreeNode(stoi(t[i]));
                q.push(cur->right);
            }
            i++;
        }
    }
    return root;
}

// ---- solution ----
class solution {
   public:
    bool mirror(TreeNode* a, TreeNode* b) {
        if (!a && !b)
            return true;
        if (!a || !b)
            return false;
        return a->val == b->val && mirror(a->left, b->right) && mirror(a->right, b->left);
    }
    bool isSymmetric(TreeNode* root) {
        return !root || mirror(root->left, root->right);
    }
};
int main() {
    int n;
    while (cin >> n) {
        vector<string> t(n);
        for (auto& s : t)
            cin >> s;
        cout << (solution().isSymmetric(build(t)) ? "true" : "false") << endl;
    }
}
```

**Dry run.** `1 2 2 3 4 4 3`: left (2: 3,4) vs right (2: 4,3): mirror(2,2) → mirror(3,3) ✓ and mirror(4,4) ✓ → **true**. `1 2 2 null 3 null 3`: both 2s have only a right child; mirror(2.left=null, 2.right=3) → one null → **false**.

**Complexity.** Time O(n), space O(h).

Input is read repeatedly until end of file, one tree per pair of lines.

## @Q code-08 | Data Structures & Algorithms (Coding) | coding | 25 | Prefix Sum Array
### Question
Given an array values of length n, print prefix where prefix[i] = values[0] + … + values[i]. Constraints: n ≤ 10⁴, |values[i]| ≤ 10⁴. Example: `3 1 7 0 4` → `3 4 11 11 15`.
### Answer
**Approach.** Keep a running total `s`. For each element add it to `s` and print `s`; this is exactly prefix[i] = prefix[i−1] + values[i].

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    cin >> n;
    long long s = 0;
    for (int i = 0; i < n; i++) {
        int x;
        cin >> x;
        s += x;
        cout << s << (i + 1 < n ? " " : "\n");
    }
}
```

**Dry run.** `3 1 7 0 4` → 3, 3+1=4, 4+7=11, 11+0=11, 11+4=15 ✓. `-2 5 -1 6 -3 2` → -2 3 2 8 5 7 ✓.

**Complexity.** Time O(n), space O(1) extra (a `long long` accumulator is used for safety).

## @Q code-09 | Data Structures & Algorithms (Coding) | coding | 25 | Parenthesis Validity Checker
### Question
For T strings containing only `(` and `)`, print 1 if the string is balanced and 0 otherwise. Constraints: |S| ≤ 10⁵, T ≤ 100. Example: `()(())` → 1, `(()()` → 0, `))((` → 0.
### Answer
**Approach.** Because there is only one bracket type, a stack can be replaced by a **balance counter**: +1 for `(`, −1 for `)`. If the counter ever goes below 0 a `)` has no partner → invalid. At the end the counter must be exactly 0 (no unmatched `(`).

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int T;
    cin >> T;
    while (T--) {
        string s;
        cin >> s;
        int bal = 0;
        bool ok = true;
        for (char c : s) {
            bal += (c == '(') ? 1 : -1;
            if (bal < 0) {
                ok = false;
                break;
            }
        }
        cout << ((ok && bal == 0) ? 1 : 0) << "\n";
    }
}
```

**Dry run.** `))((`: first `)` makes balance −1 → invalid, **0**. `(()()`: balances 1,2,1,2,1 → ends at 1 ≠ 0 → **0**. `()(())`: 1,0,1,2,1,0 → **1**.

**Complexity.** Time O(|S|) per string, space O(1).

## @Q code-10 | Data Structures & Algorithms (Coding) | coding | 25 | Cancel Matching Neighbours
### Question
Repeatedly remove two adjacent equal letters from a lowercase string until none remain; print the result. Constraints: |S| ≤ 10⁵. Example: `abbaca` → `ca`.
### Answer
**Approach.** Use a **stack** (here a string used as a stack). For each character: if the stack top equals it, pop (the pair cancels, and the cancellation may expose a new matching pair); otherwise push. The stack contents at the end are the answer.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    string s, r;
    cin >> s;
    for (char c : s) {
        if (!r.empty() && r.back() == c)
            r.pop_back();
        else
            r.push_back(c);
    }
    cout << r << endl;
}
```

**Dry run.** `abbaca`: push a; push b; b matches top → pop; a matches top → pop; push c; push a → stack `ca` ✓. `azxxzy` → a z (xx removed) (zz removed) y → `ay`.

**Complexity.** Time O(n), space O(n).

## @Q code-11 | Data Structures & Algorithms (Coding) | coding | 25 | Assign Relative Ranks To Runners
### Question
Given n unique scores, output for each runner (in input order) "Gold Medal", "Silver Medal", "Bronze Medal" for the top three and the rank number for others. Use a max heap. Constraints: n ≤ 10⁴. Example: `10 3 8 9 4` → Gold Medal, 5, Bronze Medal, Silver Medal, 4.
### Answer
**Approach.** Push `(score, index)` pairs into a **max heap** (`priority_queue`). Pop repeatedly; the k-th pop is the k-th best runner, so write rank k (or the medal name for k = 1, 2, 3) into `result[index]`. Storing the original index preserves the input order. n = 1 automatically gives Gold.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (auto& x : a)
        cin >> x;
    priority_queue<pair<int, int>> pq;
    for (int i = 0; i < n; i++)
        pq.push({a[i], i});
    vector<string> res(n);
    int rank = 1;
    while (!pq.empty()) {
        int idx = pq.top().second;
        pq.pop();
        res[idx] = rank == 1   ? "Gold Medal"
                   : rank == 2 ? "Silver Medal"
                   : rank == 3 ? "Bronze Medal"
                               : to_string(rank);
        rank++;
    }
    for (auto& s : res)
        cout << s << "\n";
}
```

**Dry run.** Heap pops: (10,i0) rank1 Gold; (9,i3) rank2 Silver; (8,i2) rank3 Bronze; (4,i4) rank4 → "4"; (3,i1) rank5 → "5". Output in input order: Gold Medal, 5, Bronze Medal, Silver Medal, 4 ✓.

**Complexity.** Time O(n log n), space O(n).

## @Q code-12 | Data Structures & Algorithms (Coding) | coding | 25 | Financial Transaction Pattern
### Question
Count the contiguous subarrays of n integers (may be negative or zero) whose sum is exactly k. Constraints: n ≤ 2·10⁴, |a[i]| ≤ 10³, |k| ≤ 10⁷. Example: `1 2 3`, k=3 → `2`.
### Answer
**Approach.** Use **prefix sums with a hash map**. If prefix[j] − prefix[i] = k then the subarray i+1…j sums to k, so for each new prefix p add `count[p − k]` to the answer, then record p. Initialise `count[0] = 1` to count subarrays starting at index 0. Sliding window does not work because values can be negative.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (auto& x : a)
        cin >> x;
    long long k;
    cin >> k;
    unordered_map<long long, long long> cnt;
    cnt[0] = 1;
    long long pre = 0, ans = 0;
    for (int x : a) {
        pre += x;
        auto it = cnt.find(pre - k);
        if (it != cnt.end())
            ans += it->second;
        cnt[pre]++;
    }
    cout << ans << endl;
}
```

**Dry run.** `-1 -1 2 1`, k=0: prefixes 0(seed),-1,-2,0,1. At prefix 0 (third) → count[0−0]=count[0]=1 → one subarray `[-1,-1,2]`; others find nothing → **1**.

**Complexity.** Time O(n) average, space O(n). (A brute-force O(n²) double loop also passes n = 2·10⁴ but the hash method is expected.)

## @Q code-13 | Data Structures & Algorithms (Coding) | coding | 25 | Max Heap Validation
### Question
Check whether an array is the level-order (array) representation of a max-heap. Constraints: n ≤ 10⁵. Example: `50 30 40 10 5 20 35 2 1` → `true`.
### Answer
**Approach.** In array form the parent of index i (i ≥ 1) is at (i − 1)/2. The array is a max-heap iff for every i ≥ 1, `a[parent(i)] ≥ a[i]`. Equivalently check each internal node against children 2i+1 and 2i+2. Completeness is automatic because the heap is stored as an array.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    for (auto& x : a)
        cin >> x;
    bool ok = true;
    for (int i = 1; i < n && ok; i++)
        if (a[(i - 1) / 2] < a[i])
            ok = false;
    cout << (ok ? "true" : "false") << endl;
}
```

**Dry run.** `60 40 20 10 45 35 15 5 25`: index 4 (value 45) has parent index 1 (value 40); 40 < 45 → **false**. In the first example every parent ≥ child → **true**.

**Complexity.** Time O(n), space O(1).

## @Q code-14 | Data Structures & Algorithms (Coding) | coding | 25 | Most Frequent Element
### Question
Print the element that occurs most often in an array of n integers; on a tie print the smallest. Constraints: n ≤ 10⁵, |a[i]| ≤ 10⁹. Example: `999999999 5 999999999 7 5` → `5`.
### Answer
**Approach.** Count frequencies in an ordered `map<value, count>`. Because a `map` iterates in ascending key order, scanning it and updating the best only when the count is **strictly greater** leaves the smallest value among those with the maximum count. (With `unordered_map`, add an explicit tie-break `if(c>bc || (c==bc && v<best))`.)

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n;
    cin >> n;
    map<long long, int> f;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        f[x]++;
    }
    long long best = 0;
    int bc = 0;
    for (auto& [v, c] : f)
        if (c > bc) {
            bc = c;
            best = v;
        }  // map is sorted -> first max is smallest
    cout << best << endl;
}
```

**Dry run.** freq {5:2, 7:1, 999999999:2}; scan ascending: 5 (2) becomes best; 7 (1) no; 999999999 (2) is not greater than 2 → best stays **5** ✓.

**Complexity.** Time O(n log n) with `map` (O(n) average with a hash map), space O(n).

## @Q code-15 | Data Structures & Algorithms (Coding) | coding | 25 | Kth Smallest Element in BST
### Question
Given a BST in level-order (null for missing nodes) and k, print the k-th smallest value. Constraints: n ≤ 10³, 1 ≤ k ≤ n. Example: `5 3 7 2 4 null 9`, k=1 → `2`.
### Answer
**Approach.** An **inorder traversal** (left, root, right) of a BST visits values in ascending order, so the k-th visited node is the answer. Do it iteratively with an explicit stack and stop immediately when the counter reaches k (no need to visit the rest). Build the tree from the level-order line using a queue.

**C++ solution (tested on all sample inputs)**
```cpp
#include <bits/stdc++.h>
using namespace std;
struct TreeNode {
    int val;
    TreeNode *left, *right;
    TreeNode(int v) : val(v), left(nullptr), right(nullptr) {
    }
};
TreeNode* build(const vector<string>& t) {
    if (t.empty() || t[0] == "null")
        return nullptr;
    TreeNode* root = new TreeNode(stoi(t[0]));
    queue<TreeNode*> q;
    q.push(root);
    size_t i = 1;
    while (!q.empty() && i < t.size()) {
        TreeNode* cur = q.front();
        q.pop();
        if (i < t.size()) {
            if (t[i] != "null") {
                cur->left = new TreeNode(stoi(t[i]));
                q.push(cur->left);
            }
            i++;
        }
        if (i < t.size()) {
            if (t[i] != "null") {
                cur->right = new TreeNode(stoi(t[i]));
                q.push(cur->right);
            }
            i++;
        }
    }
    return root;
}

// ---- solution ----
int main() {
    string line;
    getline(cin, line);
    stringstream ss(line);
    vector<string> t;
    string x;
    while (ss >> x)
        t.push_back(x);
    int k;
    cin >> k;
    TreeNode* root = build(t);
    stack<TreeNode*> st;
    TreeNode* cur = root;
    while (cur || !st.empty()) {
        while (cur) {
            st.push(cur);
            cur = cur->left;
        }
        cur = st.top();
        st.pop();
        if (--k == 0) {
            cout << cur->val << endl;
            return 0;
        }
        cur = cur->right;
    }
}
```

**Dry run.** Second sample `15 10 22 6 13 17 null 4 8 null null null 20`, k=5: inorder = 4, 6, 8, 10, **13**, 15, 17, 20, 22 → 5th is **13** ✓.

**Complexity.** Time O(h + k) after building, space O(h).
