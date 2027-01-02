import ast
import json
from typing import Any

# Common preamble injected before user's LeetCode Solution class
_COMMON_PREAMBLE = """from typing import List, Optional, Dict, Set, Tuple
from collections import defaultdict, Counter, deque, OrderedDict
import heapq, bisect, math, itertools, sys

class TreeNode:
    def __init__(self, val: int = 0, left: Optional['TreeNode'] = None, right: Optional['TreeNode'] = None):
        self.val = val
        self.left = left
        self.right = right

class ListNode:
    def __init__(self, val: int = 0, next: Optional['ListNode'] = None):
        self.val = val
        self.next = next

"""

_HELPERS = """
def _pyarena_build_tree(arr):
    if not arr or arr[0] == -1:
        return None
    root = TreeNode(arr[0])
    q = deque([root])
    i = 1
    while q and i < len(arr):
        node = q.popleft()
        if i < len(arr) and arr[i] != -1:
            node.left = TreeNode(arr[i])
            q.append(node.left)
        i += 1
        if i < len(arr) and arr[i] != -1:
            node.right = TreeNode(arr[i])
            q.append(node.right)
        i += 1
    return root

def _pyarena_build_linked_list(vals, pos):
    if not vals:
        return None
    nodes = [ListNode(v) for v in vals]
    for i in range(len(nodes) - 1):
        nodes[i].next = nodes[i + 1]
    if 0 <= pos < len(nodes):
        nodes[-1].next = nodes[pos]
    return nodes[0]

def _pyarena_get_method(sol, preferred):
    if hasattr(sol, preferred):
        return getattr(sol, preferred)
    for name in dir(sol):
        if not name.startswith("_") and callable(getattr(sol, name)):
            return getattr(sol, name)
    raise AttributeError(f"Solution.{preferred} method not found.")

def _pyarena_format(val, bool_yes_no=False):
    if isinstance(val, bool):
        if bool_yes_no:
            return "YES" if val else "NO"
        return "true" if val else "false"
    if isinstance(val, float):
        return f"{val:.1f}"
    if isinstance(val, (list, tuple)):
        if not val:
            return ""
        if all(isinstance(x, (list, tuple)) for x in val):
            return "\\n".join(" ".join(str(y) for y in row) for row in val)
        if all(isinstance(x, str) for x in val):
            return "\\n".join(val)
        return " ".join(str(x) for x in val)
    return str(val)
"""

_QUESTION_DRIVERS: dict[str, tuple[str, str]] = {
    "q-01": (
        "twoSum",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
target = int(raw[1+n])
res = _pyarena_get_method(Solution(), "twoSum")(nums, target)
print(_pyarena_format(res))
""",
    ),
    "q-02": (
        "isPalindrome",
        """
s = sys.stdin.read().rstrip("\\r\\n")
res = _pyarena_get_method(Solution(), "isPalindrome")(s)
if isinstance(res, str):
    print(res.strip().upper())
else:
    print(_pyarena_format(bool(res), bool_yes_no=True))
""",
    ),
    "q-03": (
        "maxSubArray",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
print(_pyarena_format(_pyarena_get_method(Solution(), "maxSubArray")(nums)))
""",
    ),
    "q-04": (
        "isValid",
        """
s = sys.stdin.read().strip()
print(_pyarena_format(_pyarena_get_method(Solution(), "isValid")(s)))
""",
    ),
    "q-05": (
        "search",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
target = int(raw[1+n])
print(_pyarena_format(_pyarena_get_method(Solution(), "search")(nums, target)))
""",
    ),
    "q-06": (
        "fib",
        """
n = int(sys.stdin.read().strip())
print(_pyarena_format(_pyarena_get_method(Solution(), "fib")(n)))
""",
    ),
    "q-07": (
        "mergeTwoLists",
        """
lines = sys.stdin.read().splitlines()
n = int(lines[0].strip()) if len(lines) > 0 and lines[0].strip() else 0
a = [int(x) for x in lines[1].split()] if len(lines) > 1 and lines[1].strip() else []
m = int(lines[2].strip()) if len(lines) > 2 and lines[2].strip() else 0
b = [int(x) for x in lines[3].split()] if len(lines) > 3 and lines[3].strip() else []
print(_pyarena_format(_pyarena_get_method(Solution(), "mergeTwoLists")(a[:n], b[:m])))
""",
    ),
    "q-08": (
        "rotate",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
k = int(raw[1+n])
res = _pyarena_get_method(Solution(), "rotate")(nums, k)
print(_pyarena_format(nums if res is None else res))
""",
    ),
    "q-09": (
        "isAnagram",
        """
lines = sys.stdin.read().splitlines()
s = lines[0].strip() if len(lines) > 0 else ""
t = lines[1].strip() if len(lines) > 1 else ""
print(_pyarena_format(_pyarena_get_method(Solution(), "isAnagram")(s, t)))
""",
    ),
    "q-10": (
        "merge",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
intervals = [[int(raw[1 + 2*i]), int(raw[2 + 2*i])] for i in range(n)]
print(_pyarena_format(_pyarena_get_method(Solution(), "merge")(intervals)))
""",
    ),
    "q-11": (
        "climbStairs",
        """
n = int(sys.stdin.read().strip())
print(_pyarena_format(_pyarena_get_method(Solution(), "climbStairs")(n)))
""",
    ),
    "q-12": (
        "coinChange",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
coins = [int(x) for x in raw[1:1+n]]
amount = int(raw[1+n])
print(_pyarena_format(_pyarena_get_method(Solution(), "coinChange")(coins, amount)))
""",
    ),
    "q-13": (
        "inorderTraversal",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
arr = [int(x) for x in raw[1:1+n]]
root = _pyarena_build_tree(arr)
print(_pyarena_format(_pyarena_get_method(Solution(), "inorderTraversal")(root)))
""",
    ),
    "q-14": (
        "levelOrder",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
arr = [int(x) for x in raw[1:1+n]]
root = _pyarena_build_tree(arr)
print(_pyarena_format(_pyarena_get_method(Solution(), "levelOrder")(root)))
""",
    ),
    "q-15": (
        "nextGreaterElement",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
print(_pyarena_format(_pyarena_get_method(Solution(), "nextGreaterElement")(nums)))
""",
    ),
    "q-16": (
        "hasCycle",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
vals = [int(x) for x in raw[1:1+n]]
pos = int(raw[1+n])
head = _pyarena_build_linked_list(vals, pos)
print(_pyarena_format(_pyarena_get_method(Solution(), "hasCycle")(head)))
""",
    ),
    "q-17": (
        "longestCommonSubsequence",
        """
lines = sys.stdin.read().splitlines()
s1 = lines[0].strip() if len(lines) > 0 else ""
s2 = lines[1].strip() if len(lines) > 1 else ""
print(_pyarena_format(_pyarena_get_method(Solution(), "longestCommonSubsequence")(s1, s2)))
""",
    ),
    "q-18": (
        "countPrimes",
        """
n = int(sys.stdin.read().strip())
print(_pyarena_format(_pyarena_get_method(Solution(), "countPrimes")(n)))
""",
    ),
    "q-19": (
        "findKthLargest",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
k = int(raw[1+n])
print(_pyarena_format(_pyarena_get_method(Solution(), "findKthLargest")(nums, k)))
""",
    ),
    "q-20": (
        "search",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
target = int(raw[1+n])
print(_pyarena_format(_pyarena_get_method(Solution(), "search")(nums, target)))
""",
    ),
    "q-21": (
        "generateParenthesis",
        """
n = int(sys.stdin.read().strip())
res = _pyarena_get_method(Solution(), "generateParenthesis")(n)
print(_pyarena_format(res))
""",
    ),
    "q-22": (
        "totalNQueens",
        """
n = int(sys.stdin.read().strip())
print(_pyarena_format(_pyarena_get_method(Solution(), "totalNQueens")(n)))
""",
    ),
    "q-23": (
        "trap",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
height = [int(x) for x in raw[1:1+n]]
print(_pyarena_format(_pyarena_get_method(Solution(), "trap")(height)))
""",
    ),
    "q-24": (
        "lengthOfLIS",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
nums = [int(x) for x in raw[1:1+n]]
print(_pyarena_format(_pyarena_get_method(Solution(), "lengthOfLIS")(nums)))
""",
    ),
    "q-25": (
        "minDistance",
        """
lines = sys.stdin.read().splitlines()
w1 = lines[0].strip() if len(lines) > 0 else ""
w2 = lines[1].strip() if len(lines) > 1 else ""
print(_pyarena_format(_pyarena_get_method(Solution(), "minDistance")(w1, w2)))
""",
    ),
    "q-26": (
        "isValidBST",
        """
raw = sys.stdin.read().strip().split()
n = int(raw[0])
arr = [int(x) for x in raw[1:1+n]]
root = _pyarena_build_tree(arr)
print(_pyarena_format(_pyarena_get_method(Solution(), "isValidBST")(root)))
""",
    ),
    "q-27": (
        "LRUCache",
        """
lines = [ln.strip() for ln in sys.stdin.read().splitlines() if ln.strip()]
cap = int(lines[0])
cache = LRUCache(cap)
out = []
for ln in lines[1:]:
    parts = ln.split()
    if parts[0] == "put":
        cache.put(int(parts[1]), int(parts[2]))
    elif parts[0] == "get":
        out.append(str(cache.get(int(parts[1]))))
print("\\n".join(out))
""",
    ),
    "q-28": (
        "myPow",
        """
raw = sys.stdin.read().strip().split()
x, n = int(raw[0]), int(raw[1])
print(_pyarena_format(_pyarena_get_method(Solution(), "myPow")(x, n)))
""",
    ),
    "q-29": (
        "lengthOfLongestSubstring",
        """
s = sys.stdin.read().rstrip("\\r\\n")
print(_pyarena_format(_pyarena_get_method(Solution(), "lengthOfLongestSubstring")(s)))
""",
    ),
    "q-30": (
        "findMedianSortedArrays",
        """
lines = sys.stdin.read().splitlines()
m = int(lines[0].strip()) if len(lines) > 0 and lines[0].strip() else 0
a = [int(x) for x in lines[1].split()] if len(lines) > 1 and lines[1].strip() else []
n = int(lines[2].strip()) if len(lines) > 2 and lines[2].strip() else 0
b = [int(x) for x in lines[3].split()] if len(lines) > 3 and lines[3].strip() else []
print(_pyarena_format(float(_pyarena_get_method(Solution(), "findMedianSortedArrays")(a[:m], b[:n]))))
""",
    ),
}

_GENERIC_DRIVER = """
import inspect as _pyarena_inspect
_sol = Solution()
_methods = [m for m in dir(_sol) if not m.startswith("_") and callable(getattr(_sol, m))]
if not _methods:
    raise AttributeError("Define a method inside class Solution.")
_fn = getattr(_sol, "solve") if hasattr(_sol, "solve") else getattr(_sol, _methods[0])
_sig = _pyarena_inspect.signature(_fn)
_params = list(_sig.parameters.values())
_raw_text = sys.stdin.read().strip()
_lines = [ln.strip() for ln in _raw_text.splitlines() if ln.strip()]

def _coerce(token, ann):
    if ann is int:
        return int(token)
    if ann is float:
        return float(token)
    if ann is str:
        return token
    try:
        return json.loads(token)
    except Exception:
        try:
            return int(token)
        except Exception:
            return token

if len(_params) == 0:
    _res = _fn()
elif len(_params) == 1:
    _ann = _params[0].annotation
    if _ann is str:
        _arg = _raw_text
    elif _ann is int:
        _arg = int(_raw_text.split()[0])
    elif len(_lines) >= 2 and _lines[0].isdigit():
        _arg = [int(x) if x.lstrip("-").isdigit() else x for x in _lines[1].split()]
    else:
        try:
            _arg = json.loads(_raw_text)
        except Exception:
            _parts = _raw_text.split()
            _arg = [int(x) for x in _parts] if len(_parts) > 1 and all(p.lstrip("-").isdigit() for p in _parts) else _coerce(_raw_text, _ann)
    _res = _fn(_arg)
else:
    _args = []
    for i, p in enumerate(_params):
        tok = _lines[i] if i < len(_lines) else ""
        _args.append(_coerce(tok, p.annotation))
    _res = _fn(*_args)
if _res is not None:
    print(_pyarena_format(_res))
"""


def has_leetcode_class(code: str, target_class: str = "Solution") -> bool:
    """Return True if the Python source defines the target class at top level."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return False
    return any(
        isinstance(node, ast.ClassDef) and node.name == target_class
        for node in tree.body
    )


def prepare_python_code(question_id: str, code: str) -> tuple[str, bool]:
    """
    If code defines a LeetCode-style class Solution (or LRUCache for q-27),
    wrap it with the test-driver harness so students only write the class method.
    Returns (executable_code, used_leetcode_harness).
    """
    target_cls = "LRUCache" if question_id == "q-27" else "Solution"
    if not has_leetcode_class(code, target_cls):
        return code, False

    if question_id in _QUESTION_DRIVERS:
        _, driver = _QUESTION_DRIVERS[question_id]
    else:
        driver = _GENERIC_DRIVER

    wrapped = (
        _COMMON_PREAMBLE
        + "\n"
        + code
        + "\n"
        + _HELPERS
        + "\n"
        + "if __name__ == '__main__':\n"
        + "\n".join("    " + ln for ln in driver.strip().splitlines())
        + "\n"
    )
    return wrapped, True
