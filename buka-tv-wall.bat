@echo off
title TV Wall Diskominfo Kota Surabaya
start "" "http://127.0.0.1:3055/"
python -m http.server 3055 --bind 127.0.0.1 --directory "%~dp0out"
