#!/bin/sh
set -eu
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
build_imports(){
 name=$1
 shift
 printf 'LIBRARY %s.dll\nEXPORTS\n' "$name" > "$work/$name.def"
 printf '%s\n' "$@" >> "$work/$name.def"
 printf 'void %s(void){}\n' "$@" | gcc -x c -c -fno-ident -fno-asynchronous-unwind-tables -o "$work/stubs.o" -
 ld -mi386pep -shared "$work/$name.def" "$work/stubs.o" --out-implib "$work/$name.a" -o "$work/mock.dll"
}
build_imports KERNEL32 GetModuleFileNameW GetEnvironmentVariableW GetFileAttributesW ExitProcess
build_imports SHELL32 ShellExecuteW
build_imports USER32 MessageBoxW
gcc -c -Os -ffreestanding -fshort-wchar -fno-ident -mabi=ms -mno-red-zone -fno-asynchronous-unwind-tables -fno-stack-protector -fpie Launcher.c -o "$work/app.o"
ld -mi386pep --no-insert-timestamp -s -e start --subsystem windows "$work/app.o" "$work"/*.a -o windows/HoSo.exe
