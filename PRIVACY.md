# 배포 파일 정보 점검

## Passession + OMP + Kiro HTTP

새 배포물은 `build/inputs.json`과 npm lock의 공개·해시 고정 입력, 공식 Passession 구성요소 및 저장소 `payload/`로 조립합니다. 호스트의 OMP/Passession 설치, Kiro CLI 인증 DB, 사용자 설정·대화·로그·회사 PAC를 복사하지 않습니다.

- 조립기는 source payload의 인증 DB·환경 파일·node_modules 혼입, literal credential 및 빌드 호스트 경로를 거부합니다. 최종 manifest는 파일별 SHA-256과 공개 다운로드 출처/SRI를 기록합니다.
- 새 HTTP 패키지에는 Kiro CLI, 프록시용 Python/Px 스택, 가짜 DXCore/DirectML DLL을 포함하지 않습니다. Passession 앱·Rust 데몬의 동일 소스 커밋과 구성요소 해시를 기록하고, OMP standalone·Node·Python 표준 라이브러리·rg·jq·전체 Git Bash는 공개 고정 입력으로 동봉합니다. native proxy는 이 저장소 C++ 소스에서 컴파일하며 공개 소스·빌드 인자·직접 DLL/API import 목록을 포함합니다.
- 배포 ZIP은 로그인 전에 만들고 테스트 사용자 데이터는 ZIP 밖의 임시 경로에 생성합니다. 테스트용 OAuth 토큰·TLS 개인키·Passession 비밀번호·회사 설정을 artifact에 넣지 않습니다.
- CI가 보존하는 qualification 자료는 비밀값/호스트 작업 경로를 제외한 `report.json`과 `utilities.json`입니다. 단위 테스트의 SSPI 서버 EXE와 토큰은 배포하지 않습니다. 네이티브 CLI 결과를 데스크톱 UI 검증으로 바꾸어 표시하지 않습니다.
- 대상 PC의 `%LOCALAPPDATA%\KiroInternal`에는 개인 인증 SQLite·설정·목록·Paseo/OMP 기록이 생성됩니다. 생성 시 현재 사용자와 SYSTEM만 허용하는 ACL을 설정합니다. 패키지 자체, Windows 계정 자격증명 저장소, 브라우저 데이터 및 OS 캐시 전체를 하나의 데이터 폴더에 격리한다고 주장하지 않습니다.
- 0.8.0부터 확장이 계정 저장소를 처음 열 때 전용 경로의 `auth.sqlite3`·`auth.sqlite`와 `accounts/<이름>.sqlite3`를 `accounts.sqlite3`로 통합합니다. 성공적으로 이전한 원본은 자동 삭제하므로 이전 버전 복구가 필요하면 모든 클라이언트를 닫고 미리 안전하게 백업하세요.
- Passession의 제공자 로그인 설정은 전용 연결의 앱 입력창을 사용하고 OMP 터미널의 `/kiro-login`은 OMP 입력창을 사용합니다. 모델 프롬프트나 대화 내용에 인증자료를 넣지 않습니다.
- private proxy는 루프백에만 열며 per-launch 임시 인증값을 부모 stdin으로 받습니다. 이 값은 명령행·설정 파일·회사 upstream 요청에 전달하지 않습니다. 회사 SSPI 인증 토큰과 로그인 자격증명은 로그에 출력하지 않습니다.
- Bun용 `proxy/trust-*.pem`은 Windows 신뢰 저장소 및 선택한 PEM의 **공개 인증서**만 포함합니다. 인증서 개인키를 내보내거나 시스템 신뢰 저장소를 변경하지 않습니다.
- `--data-dir`가 사용자 홈과 다른 드라이브면 OMP의 부가 캐시·로그·worktree·런타임 상태는 홈의 `.kiro-internal-omp/<데이터 경로 해시>`에 생성됩니다. 계정·설정·모델·세션은 지정 데이터 폴더의 `omp/agent`에 유지하며 기존 `~/.omp`를 사용하지 않습니다.
- Passession 데스크톱 upstream은 실행 시 HKCU toast/AUMID 및 CLSID `LocalServer32` 등록을 자기 실행 파일로 갱신합니다. 설치된 Paseo Sessions의 알림 활성화 대상이 바뀔 수 있으며 완전한 레지스트리 무변경 포터블 앱은 아닙니다. 해당 변경을 피하려면 `start.cmd --no-app`과 CLI를 사용합니다.

빌드 manifest와 ZIP SHA-256으로 확인할 수 있는 조립 범위이며, 모든 형태의 비밀 정보가 없다는 수학적 보증이나 공급망 인증은 아닙니다. 공식 upstream 바이너리 자체의 일반 빌드 경로·테스트 fixture·암호화 라이브러리 문자열은 사용자/회사 데이터와 구분해야 합니다. 실행 후 폴더를 재압축해 공유하지 말고 원본 배포 ZIP을 사용하세요.

## 기존 Kiro CLI 2.22.0 실험용 패키지

검사 대상: `kiro-terminal-2.22.0-hv2019-experimental.zip`

SHA-256: `272d612183829325a79eec0e31f380d120c07d1bfe0ae40c89eb7f07db0e20d0`

## 결과

점검 범위에서 개인·회사 환경에서 가져온 사용자명, PC 이름, 로컬 작업 경로, 회사 도메인·이메일, 프록시/PAC 주소, 로그인 데이터 또는 인증 키는 발견되지 않았습니다.

- ZIP에는 909개 파일이 있으며, 내부 Python ZIP의 541개 파일도 문자열 검사에 포함했습니다.
- `data/`에는 기본 옵션만 담은 `settings/cli.json` 하나가 있습니다. 인증 캐시, 대화 기록, 사용자 로그를 포함하지 않습니다.
- 프록시 서버와 PAC 주소는 비어 있습니다. `127.0.0.1`은 실행할 PC 내부의 프록시에 사용하는 루프백 주소입니다.
- 알려진 로컬 식별자와 경로의 UTF-8/UTF-16LE 표현, GitHub/AWS 키 패턴 및 개인키 시작 문자열을 검사했습니다.
- 문자열 검사에서 감지된 항목은 공식 배포 파일과 SHA-256이 일치했습니다. 사용자명처럼 보인 문자열은 다른 식별자의 일부였고, 개인키 시작 문자열은 암호화 라이브러리의 형식 처리 코드였습니다. 검토한 후보에서 완성된 개인키 블록은 발견되지 않았습니다.
- 사용자 데이터 폴더나 로컬 분석 로그를 Git 업로드 입력으로 사용하지 않았습니다.

지원 OS, 프로그램 버전, 기본 설정, 공식 구성요소의 원래 빌드 경로 같은 일반 기술 정보는 포함돼 있습니다. 이 문서는 모든 환경 정보가 제거됐다는 뜻이 아니라, 사용자의 개인·회사 환경 정보 포함 여부를 위 범위에서 검사한 결과입니다. 패턴 검사는 모든 형태의 비밀 정보를 수학적으로 배제하는 보증은 아닙니다.

## 실행 후 데이터

실행 시 현재 사용자의 Windows/PAC 설정을 읽으며, 로그인과 사용 과정에서 로컬 데이터가 생성될 수 있습니다. 사용한 폴더를 다시 압축해 공유하지 말고 이 저장소의 원본 배포 ZIP을 사용하세요. 모든 인증 캐시가 `KIRO_HOME` 안에 완전히 격리된다고 가정하지 않습니다.
