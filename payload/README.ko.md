# Passession + OMP + Kiro HTTP 0.8.1 — Windows x64

**Passession 네이티브 앱 → OMP → Kiro HTTP → 승인된 프록시/게이트웨이 → Kiro 서비스** 구성입니다. 예전 Paseo 웹 UI와 JavaScript 데몬은 포함하지 않습니다. OMP가 파일·명령·도구 실행과 대화 기록을 담당합니다. Kiro CLI·WezTerm·Electron·별도 브라우저 엔진은 필요하지 않습니다.

## 동봉 버전

| 구성요소 | 고정 버전 |
|---|---|
| Passession 앱·Rust 데몬/CLI | 0.13.82 (`psess-sessions.exe`·`psess.exe`) |
| OMP | 19.8.6 |
| `omp-kiro` HTTP 확장 | 0.9.2 (`344de06` 원본 코드) |
| Node.js | 26.13.1 LTS |
| Python 표준 라이브러리 | 3.15.2 |
| ripgrep / jq | 15.2.0 / 1.8.2 |
| 전체 Git for Windows·Git Bash | 2.56.1.windows.1 |
| 프록시 | 이 저장소의 WinHTTP·SSPI 네이티브 helper |

실행 시 최신 버전을 다운로드하지 않습니다. 입력 출처·소스 커밋·SHA-256·전체 파일 목록은 `bundle-manifest.json`, 라이선스는 `LICENSES/` 및 각 구성요소에 있습니다. 공식 upstream 데몬의 웹 리소스는 그대로 동봉하지만 전용 데몬에서는 웹 UI를 끕니다. in-app update와 내장 Tailscale은 포함하지 않습니다.

OMP에는 `app/omp-network-policy.json`을 적용합니다. 같은 OMP 버전의 공식 정적 카탈로그·동적 제공자 레지스트리에서 기본 제공자 전체를 비활성화하여 Kiro 이외의 모델 목록을 자동 조회하지 않습니다. OMP 시작 시 업데이트 확인·자동 업데이트·marketplace 자동 갱신도 끕니다. 사용자가 직접 실행한 네트워크 도구를 차단하는 방화벽은 아닙니다.

## 이전 버전에서 업데이트

기존 폴더에서 `stop.cmd`를 실행하고 앱과 OMP 터미널을 모두 닫으세요. **0.8.0에서 업데이트할 때는 기존 계정 DB를 그대로 사용합니다.** 0.7.x 이하에서는 계정 DB 형식이 바뀝니다. 이전 버전으로 돌아갈 수 있어야 한다면 먼저 개인 데이터 폴더를 안전하게 백업하세요. 새 폴더에 압축을 풀고 기존 데이터 경로로 `setup.cmd` → `start.cmd`를 실행합니다. 확장이 처음 계정 DB를 열 때 `auth.sqlite3`·`auth.sqlite`와 `accounts/<이름>.sqlite3`를 `accounts.sqlite3`로 통합하며, 성공적으로 옮긴 원본은 자동 삭제합니다. `auth.cmd accounts`로 계정을 확인하고 **Kiro HTTP** 모델 목록을 갱신하세요. 기존 대화에서 새로 추가한 계정의 모델도 선택할 수 있습니다.

## 처음 사용

1. ZIP 전체를 **새 폴더**에 풉니다. 이전 설치 위에 덮어쓰지 마세요. GitHub Source code ZIP은 실행 패키지가 아닙니다.
2. `setup.cmd`로 동봉 OMP 플러그인의 비샌드박스 실행을 검토·승인하고 개인 데몬 비밀번호를 정합니다.
3. 회사망에서는 아래 `network.cmd`로 승인된 Windows 시스템/PAC 또는 수동 프록시를 설정합니다.
4. `start.cmd`로 Passession을 엽니다. 실행기 창을 유지하세요. 이 전용 데몬에 연결된 앱의 설정에서 **Kiro HTTP** 제공자의 로그인 설정을 엽니다. 모델을 선택하거나 대화를 만들기 전에도 사용할 수 있습니다. 표시되는 기업 인증 링크를 직접 열어 승인하세요.
   회사 SSO를 사용하면 계정 이름, AWS 액세스 포털 시작 주소, IAM Identity Center가 설정된 리전을 눈으로 확인하며 입력할 수 있습니다. 리전은 모델 리전과 다를 수 있습니다. 브라우저에서 복사한 포털 홈 주소가 `/start/#/`로 끝나도 됩니다.
5. 로그인 후 **Kiro HTTP** 모델 목록을 갱신하고 실제 계정 모델을 선택합니다. 시작과 일반 목록 보기에서 외부 모델을 요청하지 않습니다.
6. 종료는 `stop.cmd`입니다. 이 전용 데이터 폴더의 데몬만 종료하며 다른 Passession/Paseo/OMP를 일괄 종료하지 않습니다.

앱 대신 CLI만 사용할 때는 `start.cmd --no-app`을 실행한 뒤 별도 창에서 `paseo.cmd`를 사용합니다. `omp.cmd`는 같은 인증·프록시·전용 설정으로 OMP 터미널을 직접 실행합니다. OMP에서 `/kiro-login`을 실행하면 자체 입력창이 열립니다. 모델이 없어도 먼저 로그인할 수 있습니다. 앱 또는 OMP 입력창을 사용할 수 없다면 아래 `auth.cmd login`으로 복구할 수 있습니다. 프로젝트 폴더에서 런처의 전체 경로를 호출하면 그 작업 폴더를 유지합니다.

기본 데몬 주소는 `127.0.0.1:16767`이며 외부 인터페이스에 공개하지 않습니다. 웹 UI를 제공하는 주소가 아닙니다. 다른 데이터 경로는 모든 명령에 동일한 `--data-dir 절대경로`를 지정하세요. 사용자 데이터는 기본 `%LOCALAPPDATA%\KiroInternal`이며 시스템 PATH·프록시·인증서 저장소는 변경하지 않습니다.

```bat
auth.cmd accounts
auth.cmd login --account work --provider identity-center --start-url https://YOUR-ORGANIZATION.awsapps.com/start --region YOUR-SSO-REGION
auth.cmd status --account work
models.cmd --account work --json
auth.cmd profiles --account work --usage
usage.cmd --account work
doctor.cmd --verify-all
omp.cmd --model kiro-http/auto
```

**한 기업 계정만 사용하려면** `auth.cmd accounts`에 표시되는 `kiro-<계정>-<프로필 ID>/<실제 모델 ID>`를 Passession 또는 OMP에서 선택하세요. `kiro-http/<모델 ID>`는 로그인한 계정·프로필을 함께 쓰는 풀입니다. 현재 경로가 요청을 거부하면 다른 경로를 사용할 수 있어 특정 계정 사용을 보장하지 않습니다. 프로필이 하나여도 고정 제공자가 표시됩니다. `auto`도 실제 계정 목록에 있는 경우에만 선택할 수 있습니다. 계정별 잔여량은 `usage.cmd --account work --profile "프로필 ARN"`으로 확인하세요. Passession 0.13.82의 내장 사용량 화면은 계정별로 DB가 분리된 구버전 형식을 기준으로 조회합니다.

추론을 지원하는 모델의 선택지는 확장이 제공하는 계정 메타데이터를 따릅니다. 추론이 필수인 모델에서 Off를 선택하거나 Auto가 Off로 결정되면 확장이 모델에서 지원하는 가장 낮은 추론 단계를 사용합니다. `models.cmd`는 실제 목록을 읽고 확장 캐시를 갱신하며 Passession 설정을 수정하거나 데몬을 재시작하지 않습니다. `--account` 없이 실행하면 모든 로그인한 경로를 대상으로 하고, `--profile ARN`을 단독으로 지정하면 `default` 계정으로 제한됩니다. 열린 Passession 화면을 갱신하려면 제공자의 모델 갱신 동작을 사용하세요.

**계정과 AWS 프로필은 다릅니다.** `--account work`는 이 PC의 로그인 이름입니다. 기존 0.6.x 로그인은 `default`이며 이름을 바꾸거나 DB를 복사할 필요가 없습니다. `login`·`import-cli`에서 이름을 생략하면 터미널에서는 질문하고 비대화형 실행에는 `--account`가 필요합니다. 같은 이름으로 다시 로그인하면 그 계정의 자격 증명을 바꿉니다.

모델 갱신에 기본 프로필 지정은 필요하지 않습니다. 로그인 화면에 여러 프로필이 표시되면 **No default**를 선택해 기본값 없이 모두 사용할 수 있습니다. 한 리전의 조회가 실패하면 모든 페이지를 확인한 다른 리전의 프로필만 사용합니다. 다음 모델 갱신 때 불완전한 목록을 다시 조회합니다. 이전에 확인한 전체 목록과 기본 프로필 선택을 일부 결과로 덮어쓰지 않습니다. 기본 프로필을 바꾸는 `auth.cmd profile --account work --profile "ARN 또는 고유 이름"`은 전체 조회가 성공해야 합니다.

`OMP catalog refresh command exited with status 1`이 뜨면 같은 데이터 경로에서 CMD는 `models.cmd --omp-json >NUL`, PowerShell은 `.\models.cmd --omp-json > $null`을 실행하세요. 오류 출력에 계정별 리전과 HTTP 상태·시간 초과·TLS 등 실패 사유가 표시됩니다. 일반 계정의 조회 대상은 `management.us-east-1.kiro.dev`와 `management.eu-central-1.kiro.dev`입니다. 둘 다 실패하면 프록시·승인된 CA·로그인 상태를 확인하세요. 인증 DB를 삭제하거나 TLS 검증을 끄지 마세요.

로그아웃은 `auth.cmd logout --account work`입니다. `auth.cmd status --account work`로 확인하세요. 다른 로그인이나 브라우저 SSO 쿠키는 삭제하지 않습니다. `--provider google`, `github`, `builder-id`, `api-key`도 지원합니다. API 키는 명령행 옵션으로 전달하지 말고 로그인 입력창 또는 표준 입력에만 입력하세요. 호출 셸의 `KIRO_API_KEY`는 전용 계정을 대신하지 않습니다.

**OMP 터미널 명령:** `/kiro`는 명령 목록, `/kiro-login`은 로그인, `/kiro-models`는 목록 갱신, `/kiro-accounts`는 계정·고정 제공자, `/kiro-status`는 상태를 표시합니다. `/kiro-profile`은 기본 계정 프로필을 다루므로 이름 있는 계정은 `auth.cmd profile --account work`를 사용하세요. Passession 로그인은 설정의 별도 입력창에서 진행합니다. 로그인 링크·인증 코드·API 키를 대화 프롬프트에 입력하지 마세요.

기존 CLI social 로그인은 `auth.cmd import-cli --account work`로 명시적으로 가져올 수 있습니다. 원본 기본 위치는 원래 사용자 홈의 `.local\share\kiro-cli\data.sqlite3`이며 `--database 절대경로`로 변경할 수 있습니다. 원본 DB는 수정하지 않지만 refresh token의 회전·폐기가 공유될 수 있어 독립적인 로그인을 권장합니다.

## 프록시·내부망·TLS

```bat
network.cmd
network.cmd --mode system
network.cmd --mode manual --proxy http://PROXY-HOST:8080
network.cmd --mode manual --pac C:\ApprovedConfig\proxy.pac
network.cmd --mode system --ca C:\ApprovedConfig\company-root.pem
network.cmd --mode direct
```

네트워크 설정을 바꾸기 전에 이 패키지의 데몬을 중지하세요. 기본값은 현재 Windows 사용자의 시스템/PAC 설정입니다. 주소·사용자명·암호를 배포물에 미리 넣지 않습니다. upstream 인증에는 현재 사용자의 SSPI Negotiate/NTLM을 사용하며 프록시 URL에 인증정보를 넣지 않습니다.

시스템/PAC 모드는 목적지별 DIRECT/프록시와 Windows 내부 주소 예외를 사용합니다. 내부 API·Git·MCP를 Kiro 도메인으로 제한하지 않습니다. 수동 고정 프록시에는 내부 주소도 전달되므로 내부 예외가 필요하면 시스템/PAC 모드를 사용하세요. 로컬 데몬/MCP 연결은 프록시를 우회합니다.

TLS와 호스트명 검증은 유지합니다. `--ca`에는 승인된 **공개 PEM 인증서만** 지정하며 개인키를 넣지 않습니다. PAC 오류를 DIRECT로 숨기지 않습니다. 지원 범위는 HTTP upstream·HTTP/CONNECT·시스템/PAC·HTTP(S)/로컬 PAC 파일입니다. SOCKS/HTTPS upstream·다음 PAC 프록시로 자동 failover는 지원하지 않습니다. PAC 서버에 인증을 위임하지 않으므로 인증이 필요하면 승인된 로컬 PAC 파일을 사용하세요.

설치·기동에는 외부 다운로드가 없지만 로그인·목록·사용량·검색·추론에는 승인된 HTTPS 연결이 필요합니다. 완전 망 분리에서는 Kiro 클라우드를 사용할 수 없습니다. 승인 검토 시작점은 `prod.us-east-1.auth.desktop.kiro.dev`, `runtime.us-east-1.kiro.dev`, `management.us-east-1.kiro.dev`이며 계정에 따라 EU Central과 지정 지역의 AWS OIDC도 사용합니다. 브라우저 로그인은 Kiro/AWS SSO/선택한 IdP의 별도 허용이 필요합니다. 이 목록은 모든 조직의 완전한 허용목록이 아닙니다.

### 작업 중 SSO 통신 오류와 0.6.0 업데이트

0.6.0에는 HTTPS/웹소켓의 유지 연결이 신규 연결 처리 스레드 8개를 점유할 수 있는 결함이 있습니다. 이 상태에서는 모델 통신 중 뒤늦게 필요한 SSO 토큰 갱신 연결도 대기합니다. 0.6.1은 유지 연결을 별도 I/O 루프에서 처리합니다. 동시 터널 상한은 128개이며 한도 초과는 새 연결에 502를 반환하고 기존 연결을 끊거나 무한 대기시키지 않습니다. 연결 종료 후에는 재시작 없이 자리를 재사용합니다.

업데이트 시 이전 폴더에서 `stop.cmd`를 실행하고 앱과 OMP 터미널을 닫은 다음, 새 ZIP을 **새 폴더**에 풉니다. 새 폴더에서 `setup.cmd`로 변경된 확장 코드를 다시 검토·승인한 다음 `start.cmd`를 실행합니다. 같은 사용자와 데이터 경로를 유지하면 기존 인증과 대화는 남습니다. 이전 래퍼 목록이 아닌 실제 모델을 보려면 **Kiro HTTP**에서 갱신하세요. 별도 `--data-dir`를 사용했다면 모든 명령에 같은 경로를 지정하세요. 인증 DB를 삭제하거나 토큰을 복사하지 마세요.

`Cannot reach AWS SSO OIDC`만으로 원인을 확정할 수는 없습니다. 업데이트 후에도 지속되면 회사망에서 `https://oidc.<SSO 리전>.amazonaws.com/token` 통신이 허용되는지 확인하세요. Identity Center 로그인에는 회사 포털 주소와 실제 SSO 리전을 함께 지정합니다. 예: `auth.cmd login --provider identity-center --start-url https://YOUR-ORGANIZATION.awsapps.com/start --region ap-northeast-2`. 인증서 검증을 끄거나 임의로 DIRECT로 우회하지 마세요.

## 도구·검색·복구

OMP 도구는 사용자 권한으로 실행합니다. Full Access는 파일 변경·명령 실행을 건별 승인 없이 허용하므로 신뢰하는 작업에서만 선택하세요. Passession OMP 모드는 Full Access, Write Approval, Always Ask이며 OS 샌드박스가 아닙니다. 플러그인 신뢰와 실제 계정 로그인은 별도 승인입니다.

`web_search`는 같은 Kiro 인증으로 Kiro `/mcp`에 검색을 요청하고 출처·인용·재현 제한을 보존합니다. 이 검색 도구가 반환 URL을 자동으로 가져오거나 다른 검색 서비스로 fallback하지는 않습니다. OMP의 다른 도구를 사용자가 실행하여 별도 네트워크 요청을 하는 것까지 막는 기능은 아닙니다.

Kiro HTTP는 응답 시작 전 일시적 생성 오류에 기본 30초 후 한 번만 재시도하고 더 긴 `Retry-After`를 지킵니다. 프로필 전환도 횟수에 포함합니다. 텍스트·추론·도구 출력 또는 과금 정보가 도착한 뒤 끊기면 자동 재전송하지 않습니다. 대화와 실제 작업 결과를 확인하고 필요한 경우에만 이어서 요청하세요. 응답을 받지 못한 요청도 이미 과금되었을 수 있습니다.

네이티브 Passession의 연결 복구는 해당 버전의 구현을 따릅니다. 예전 웹 UI에 적용했던 고정 30초 패치를 새 앱에도 적용했다고 주장하지 않습니다. 전송 수락 여부가 불명확한 변경 요청은 내역부터 확인하세요.

## 동봉 유틸리티

Python(`python.exe`, `python3.exe`)·ripgrep(`rg`)·jq·전체 Git Bash를 포함합니다. 런처의 자식 프로세스에만 PATH를 적용하고 활성 virtualenv/Conda의 Python을 우선합니다. 원래 HOME/USERPROFILE과 Git/SSH 설정은 유지합니다.

Python은 격리된 표준 라이브러리 유틸리티입니다. pip/ensurepip/Tk/과학 패키지·완전한 프로젝트 개발 환경은 포함하지 않으며 현재 폴더나 스크립트 옆 모듈을 자동 import하지 않습니다. 표준 입출력은 UTF-8이고 일반 파일은 `encoding="utf-8"`을 명시하세요. `-S`는 입출력 사용자 설정도 생략합니다. 세부 범위는 `manifests/utilities.json`과 `LICENSES/UTILITY-CHANGES.txt`에 있습니다.

Node wrapper의 프로세스별 V8 old-space 설정은 OMP/Bun·네이티브 앱·전체 RSS의 메모리 상한이 아닙니다. 실제 사용량은 동시 세션과 작업에 따라 달라집니다.

## 이전 데이터와 검증 한계

기존 0.5의 직접 HTTP 세션을 OMP 세션으로 자동 변환하지 않습니다. 새 네이티브/OMP 상태는 이전 기록과 분리하고 이전 기록을 삭제하지 않습니다. 과거 세션을 재개하려면 원래 배포본을 보관하세요. 새 패키지는 다른 사용 중인 Passession/OMP 설치를 업데이트하거나 재시작하지 않습니다.

개인 인증·설정·대화가 있는 데이터 폴더를 재배포하지 마세요. 현재 사용자와 SYSTEM용 ACL로 보호하지만 프로그램이 실행하는 모든 도구·OS 캐시를 한 폴더에 격리하는 샌드박스는 아닙니다.

OMP의 계정·설정·세션·모델은 `<data-dir>\omp\agent`에 저장합니다. 데이터 폴더와 사용자 홈이 서로 다른 드라이브이면 OMP의 부가 로그·캐시·worktree·런타임 상태는 홈의 `.kiro-internal-omp\<데이터 경로 해시>`에 따로 저장합니다(`doctor.cmd`의 `ompMachineRoot`). 기존 `~\.omp`와 공유하지 않습니다.

네이티브 앱은 Windows 세션당 한 인스턴스만 지원합니다. 다른 `psess-sessions.exe`가 실행 중이면 실행기가 앱 기동을 거부합니다. **앱 시작 시 upstream이 HKCU 알림/AUMID·CLSID 등록을 자기 EXE 경로로 갱신합니다.** 설치된 Passession의 알림 활성화 대상도 바뀔 수 있습니다. 완전히 무설치·레지스트리 무변경인 앱은 아니며, 이 영향이 허용되지 않는 PC에서는 `--no-app`과 CLI를 사용하세요.

`doctor.cmd --verify-all`은 파일 무결성을 확인하며 실서비스 로그인·추론 성공을 의미하지 않습니다. 제어된 upstream 검사도 실제 회사망·PAC·SSPI·계정 권한·할당량의 현장 검증을 대신하지 않습니다. **Server 2019/build 17763 호환성은 확인되지 않았습니다.** 최신 구성요소를 과거 OS에서 실행할 수 있다고 가정하지 마세요.
