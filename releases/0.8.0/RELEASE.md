# 0.8.0 — Passession 0.13.82, OMP 19.8.6, Kiro HTTP 0.9.1

- Passession의 공식 Windows x64 앱·데몬과 OMP standalone을 업데이트했습니다. 기존 `paseo.cmd` 명령은 그대로 사용합니다.
- `omp-kiro`는 [3cee11a](https://github.com/emotionbug/omp-kiro/commit/3cee11ad829dc3786bcb46afb2fb185f5b03831a) 기준입니다. 열린 대화에서 새 계정의 모델을 선택할 수 있도록 목록 갱신 명령을 Passession의 새 PSESS 규약에 맞췄습니다.
- 생성 요청은 응답 시작 전 일시적 오류에 한 번만 재시도합니다. 응답이 일부 도착한 뒤 끊기면 자동으로 다시 보내지 않습니다. 작업 결과를 확인하고 필요한 경우에만 이어서 요청하세요.

**업데이트 전:** 이전 폴더에서 `stop.cmd`를 실행하고 앱과 OMP 터미널을 모두 닫으세요. 계정 저장소를 처음 열면 기존 로그인 파일을 `accounts.sqlite3`로 통합하고 성공적으로 옮긴 원본을 삭제합니다. 구버전 복구가 필요하면 먼저 개인 데이터 폴더를 안전하게 백업하세요.

새 ZIP을 **새 폴더**에 풀고 기존 데이터 경로로 `setup.cmd` → `start.cmd`를 실행하세요. 확장을 다시 검토·승인한 뒤 **Kiro HTTP → 모델 새로고침**으로 목록을 갱신하세요. 계정별 할당량은 `usage.cmd --account work --profile "프로필 ARN"`으로 확인하세요. Passession의 내장 사용량 화면은 구버전 계정별 DB 형식을 기준으로 조회합니다.
