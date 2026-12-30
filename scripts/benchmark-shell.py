"""Measure local shell assembly separately from Wayland runtime performance."""
import platform
import statistics
import subprocess
import sys
import time


def assemble():
    """Function `assemble`."""
    start = time.perf_counter()
    subprocess.run(["make", "beonux-shell"], check=True, stdout=subprocess.DEVNULL)
    return time.perf_counter() - start


def main():
    """Print the computer, five times and the middle one."""
    print(platform.system(), platform.release(), platform.machine(), sys.version.split()[0])
    assemble()
    samples = [assemble() for _ in range(5)]
    print("Seconds", *(f"{t:.3f}" for t in samples))
    print("Median", round(statistics.median(samples), 3))


if __name__ == "__main__":
    main()
