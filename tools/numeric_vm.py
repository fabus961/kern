"""JSON test adapter for the KERN 01 Python interpreter."""
import json
from pathlib import Path
import sys
import timeit

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.kern_vm import Fault, load


def request(job):
    try:
        blob = bytes.fromhex(job["hex"])
        execute = load(blob)
        def run():
            return execute(job["input"], **job.get("options", {}))
        result = run()
        if job.get("measure"):
            def measure(action):
                return sorted(timeit.repeat(action, repeat=9, number=1000))[4]*1000
            return dict(result=result, loadUs=measure(lambda: load(blob)), runUs=measure(run))
        return result
    except Fault as error:
        return {"error": str(error)}
    except (ValueError, OverflowError):
        return {"error": "BYTECODE"}


if __name__ == "__main__":
    print(json.dumps([request(job) for job in json.load(sys.stdin)], allow_nan=False))
