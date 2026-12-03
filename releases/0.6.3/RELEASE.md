# Passession + OMP + Kiro HTTP 0.6.3 · Windows x64

| 구성요소 | 0.6.2 → 0.6.3 |
|---|---|
| Passession 앱·데몬 | 0.13.35 → [0.13.56](https://github.com/emotionbug/Passession/releases/tag/v0.13.56) |
| OMP | 18.22.0 → [19.4.1](https://github.com/can1357/oh-my-pi/releases/tag/v19.4.1) |
| omp-kiro | 0.5.2 → [0.8.1 (`87da56a5`)](https://github.com/emotionbug/omp-kiro/commit/87da56a5d308799fba434c558ff08eef718778f7) |

기존 폴더에서 `stop.cmd`를 실행하고 앱과 OMP 터미널을 닫은 뒤, 새 ZIP을 **새 폴더**에 풉니다. 기존과 같은 데이터 경로에서 `setup.cmd`로 새 플러그인 코드를 검토·승인한 뒤 `auth.cmd accounts`, `models.cmd`, `start.cmd` 순서로 실행하세요. 기존 로그인은 `default`입니다. 새로 로그인할 필요도, 인증 DB를 옮길 필요도 없습니다. 별도 `--data-dir`를 사용했다면 모든 명령에 같은 경로를 지정하세요.

### 이름 있는 계정으로 기업 로그인

```bat
auth.cmd login --account work --provider identity-center --start-url https://YOUR-ORGANIZATION.awsapps.com/start --region YOUR-SSO-REGION
auth.cmd profiles --account work
auth.cmd profile --account work --profile "목록에서 확인한 ARN"
models.cmd --account work
auth.cmd accounts
```

AWS 프로필이 여러 개여도 로그인을 반복하지 마세요. 해당 계정의 프로필을 선택하고, 특정 기업 계정으로만 요청하려면 `accounts`가 표시한 **고정 제공자**의 모델을 사용하세요. `kiro-http/<모델>`은 로그인한 계정·프로필을 함께 쓰는 풀입니다. `auth.cmd logout --account work`는 `work`만 로그아웃합니다.

WinHTTP/SSPI 프록시, Python 표준 라이브러리, ripgrep, jq, 전체 Git Bash는 유지합니다. 데몬의 공식 웹 리소스는 포함하지만 기존과 같이 로컬 전용 데몬과 네이티브 앱을 사용하며 웹 UI는 활성화하지 않습니다. 회사 SSO의 브라우저 승인·실계정 추론·회사 PAC·Windows Server 2019·데스크톱 GUI는 로컬 합성 계정 검증 범위 밖입니다.
