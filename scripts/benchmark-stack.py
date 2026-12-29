#!/usr/bin/env python3
"""
Measures real Wasm binary size, minimum memory pages (RAM headroom), and
__stack_pointer initial offset for `tollbox-paymaster` built with:
  1. Rust default wasm stack (1 MiB / 1,048,576 bytes)
  2. Tollbox Protocol 30 setting (16 KiB / 16,384 bytes)

Outputs JSON to stdout and never modifies the project's primary target/.
"""
import json
import os
import pathlib
import subprocess
import sys
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent


def parse_wasm_memory_and_stack(wasm_path: pathlib.Path) -> dict:
    b = wasm_path.read_bytes()
    pos = 8
    mem_pages = None
    sp_init = None
    while pos < len(b):
        sec = b[pos]
        pos += 1
        sz = 0
        shift = 0
        while True:
            bt = b[pos]
            pos += 1
            sz |= (bt & 0x7F) << shift
            if not (bt & 0x80):
                break
            shift += 7
        end = pos + sz
        if sec == 5:
            q = pos + 2
            mn = 0
            sh = 0
            while True:
                bt = b[q]
                q += 1
                mn |= (bt & 0x7F) << sh
                if not (bt & 0x80):
                    break
                sh += 7
            mem_pages = mn
        if sec == 6:
            cnt = b[pos]
            q = pos + 1
            if cnt >= 1 and b[q] == 0x7F and b[q + 1] == 1 and b[q + 2] == 0x41:
                v = 0
                sh = 0
                q += 3
                while True:
                    bt = b[q]
                    q += 1
                    v |= (bt & 0x7F) << sh
                    if not (bt & 0x80):
                        break
                    sh += 7
                sp_init = v
        pos = end
    return {
        "wasmBytes": len(b),
        "memMinPages": mem_pages,
        "memMinBytes": (mem_pages or 0) * 65536,
        "stackPointerBytes": sp_init,
    }


def main():
    optimized_wasm = ROOT / "target" / "wasm32v1-none" / "release" / "tollbox_paymaster.wasm"
    if not optimized_wasm.exists():
        print("Build tollbox_paymaster.wasm first with `stellar contract build`.", file=sys.stderr)
        sys.exit(1)

    opt_stats = parse_wasm_memory_and_stack(optimized_wasm)

    with tempfile.TemporaryDirectory(prefix="tollbox-bench-") as tmp:
        env = os.environ.copy()
        env["CARGO_TARGET_DIR"] = tmp
        env["STELLAR_CLI_VERSION"] = "30.1.0"
        env["SOROBAN_SDK_BUILD_SYSTEM_SUPPORTS_SPEC_SHAKING_V2"] = "1"
        cargo_reg = pathlib.Path.home() / ".cargo" / "registry" / "src"
        env["CARGO_TARGET_WASM32V1_NONE_RUSTFLAGS"] = (
            f"-C link-arg=-zstack-size=1048576 --remap-path-prefix={cargo_reg}="
        )
        env.pop("CARGO_BUILD_RUSTFLAGS", None)
        subprocess.run(
            [
                "cargo",
                "rustc",
                "--manifest-path=contracts/tollbox-paymaster/Cargo.toml",
                "--crate-type=cdylib",
                "--target=wasm32v1-none",
                "--release",
            ],
            cwd=ROOT,
            env=env,
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        raw_default = pathlib.Path(tmp) / "wasm32v1-none" / "release" / "tollbox_paymaster.wasm"
        opt_default = pathlib.Path(tmp) / "tollbox_paymaster_1mib_opt.wasm"
        subprocess.run(
            ["stellar", "contract", "optimize", "--wasm", str(raw_default), "--wasm-out", str(opt_default)],
            cwd=ROOT,
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        default_stats = parse_wasm_memory_and_stack(opt_default)

    result = {
        "default_1MiB_stack": default_stats,
        "tollbox_16KiB_stack": opt_stats,
        "ramHeadroomSavedBytes": default_stats["memMinBytes"] - opt_stats["memMinBytes"],
        "ramHeadroomSavedMiB": round((default_stats["memMinBytes"] - opt_stats["memMinBytes"]) / (1024 * 1024), 3),
        "stackBytesSaved": default_stats["stackPointerBytes"] - opt_stats["stackPointerBytes"],
    }
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
