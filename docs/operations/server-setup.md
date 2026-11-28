# 최초 서버 준비 기록 (SWR-057)

- 일시: 2026-11-28
- 실행자: Claude(민수님 일괄 승인 하에)
- 대상: Lightsail 서버(Tailscale 이름 `lightsail-svr`). 공인 IP는 이 문서에 적지 않는다(GitHub production 환경 비밀값 `DEPLOY_HOST`).
- 서버 사양(SSH로 조회): x86_64, vCPU 2, 메모리 2GB, 스왑 2GB, 디스크 58GB, Ubuntu 24.04.5

## 허용된 수작업 범위 (C-11)

| 항목 | 한 일 | 확인 |
|---|---|---|
| 실행 환경 설치 | Ubuntu 패키지 `docker.io` 설치, `systemctl enable --now docker` | Docker 29.1.3, enabled |
| 배포 자격 등록 | 사용자 `lobo77deploy` 생성(비밀번호 없음, docker 그룹). CI 전용 ed25519 키를 `command="/usr/local/bin/lobo77-deploy",restrict` 옵션으로 등록 | 아래 시험 |
| 배포 스크립트 설치 | `scripts/server/lobo77-deploy`를 `/usr/local/bin/lobo77-deploy`(root 소유, 755)로 설치 | 파일 확인 |
| HTTP 포트 개방 | **미완료.** Lightsail 방화벽은 AWS 콘솔에서만 바꿀 수 있고, Claude는 AWS 접근 수단이 없다. 서버 자체 방화벽(ufw)은 비활성이다 | 인터넷에서 80 접속 시간 초과(2026-11-28) |

## 배포 키 제한 시험 (2026-11-28)

| 시도 | 결과 |
|---|---|
| 셸 명령 `id` | `STEP input FAIL`, 종료 코드 2 |
| 명령 끼워 넣기 `v1.2.3; id` | `STEP input FAIL`, 종료 코드 2 |
| 게시되지 않은 태그 `v9.9.9` | `STEP pull FAIL`(레지스트리 거부), 종료 코드 3 |
| 포트 전달 `-L` | `administratively prohibited` |
| 공인 IP로 접속, 호스트 키 엄격 검사 | 성공(known_hosts는 `DEPLOY_KNOWN_HOSTS`) |

## 인스펙션 (서버 SSH 설정)

- `sshd -T` 결과는 다음과 같다: `passwordauthentication no`, `pubkeyauthentication yes`, `permitrootlogin without-password`(키로만 루트 로그인).
- 아키텍처 6장의 가정 "비밀번호 로그인 꺼짐"이 맞음을 확인했다.

## 비밀값 (GitHub production 환경)

- `DEPLOY_HOST`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_SSH_KEY`를 `gh secret set --env production`으로 등록했다.
- 개인키 원본은 Claude 세션의 임시 폴더에만 있었고 저장소에 넣지 않았다. 세션이 끝나면 지운다.

## 배포 스크립트 갱신 (2026-11-28, v0.1.1)

- digest 입력과 되돌리기를 넣은 새 스크립트를 같은 방식(scp → `install -o root -m 755`)으로 설치했다.
- 저장소 파일과 서버 파일의 sha256 앞 16자리가 같다(`7c66520d05d66bd8`).
- 서버에서 배포 계정으로 직접 실행해 확인했다.
  - 태그만 넣으면 종료 코드 2
  - 없는 digest면 종료 코드 3
- C-11의 범위(배포 스크립트 설치)를 다시 쓴 것이다. 앞으로 스크립트 갱신을 어떻게 할지는 남은 과제다.
- 배포 개인키의 로컬 사본은 2026-11-28 삭제했다(`shred -u`). 키는 GitHub production 비밀값에만 있다.
