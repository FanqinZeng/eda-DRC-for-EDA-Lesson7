# DRC 07  |  EDA Studio  |  Python 3.9+
# check(v, m1, c, limit) -> (M1 passes, M2 passes, boolean hit)
# Rectangles have coordinates (x0, y0, x1, y1). M1 is a list.
# Enclosure needs the minimum of four margins >= limit.
# A boolean hit needs positive overlap on M1 and no positive overlap on M2.
# Output must contain exactly three Python bools.
# Based on Yongfu Li, EDA Learning (CC BY 4.0), adapted by FanqinZeng
# https://github.com/yongfu-li/eda-learning

def overlaps(v, r):
    x = min(v[2], r[2]) - max(v[0], r[0])
    y = min(v[3], r[3]) - max(v[1], r[1])
    return x > 0 and y > 0


def margin_ok(v, r, limit):
    left = v[0] - r[0]
    right = r[2] - v[2]
    bottom = v[1] - r[1]
    top = r[3] - v[3]
    return min(left, right, bottom, top) >= limit


def check(v, m1, c, limit):
    ok1 = any(margin_ok(v, r, limit) for r in m1)
    ok2 = margin_ok(v, c, limit)
    hit = (any(overlaps(v, r) for r in m1)
           and not overlaps(v, c))
    return ok1, ok2, hit

if __name__ == "__main__":
    tests = [
        ("Textbook", [[5,3,7,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[4,8,14,12],1], [True,False,True]),
        ("Exactly one", [[5,3,7,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[4,2,14,6],1], [True,True,False]),
        ("Edge touch", [[5,3,7,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[4,5,14,9],1], [True,False,True]),
        ("Corner touch", [[5,3,7,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[7,5,17,9],1], [True,False,True]),
        ("Flush below", [[5,3,7,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[4,3,14,7],1], [True,False,False]),
        ("Flush above", [[5,3,7,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[4,1,14,5],1], [True,False,False]),
        ("One square", [[5,3,7,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[6,4,16,8],1], [True,False,False]),
        ("Over B on M1", [[12,3,14,5],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[4,8,14,12],1], [False,False,True]),
        ("Off M1", [[5,10,7,12],[[2,2,10,6],[11,2,15,5],[18,2,19,8]],[4,8,14,12],1], [False,False,False]),
    ]
    passed = 0
    for title, args, want in tests:
        try:
            got = check(*args)
            ok = (isinstance(got, (tuple, list)) and all(type(x) is bool for x in got) and list(got) == want)
            passed += int(ok)
            print("PASS" if ok else "FAIL", title, "got", got, "expected", want)
        except Exception as error:
            print("ERROR", title, type(error).__name__, error)
    print(f"{passed}/{len(tests)}")
    if passed != len(tests):
        raise SystemExit(1)
