from strength_engine import BKTree, StringMetrics

def test_crash():
    tree = BKTree(StringMetrics.levenshtein)
    tree.add("password")
    tree.add("admin")
    tree.add("qwerty")
    
    print("Testing trace search...")
    try:
        res = tree.trace_search("qwerty", 2)
        print("Success:", res)
    except Exception as e:
        print("CRASHED:", e)
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_crash()
