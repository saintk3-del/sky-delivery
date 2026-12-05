# Supabase 독립형 팬 게시판 V2 (연결 대기)
기존 GitHub 게시판은 유지한다. community-v2/index.html은 설정이 완료될 때까지 비활성 상태이다.
1. 전용 Supabase 프로젝트 생성. SQL Editor에서 schema.sql 검토 후 실행. 다른 프로젝트/DB에 적용하지 않는다.
2. Auth에서 익명 로그인 활성화, Email 비밀번호 로그인 활성화. 관리자 계정은 Dashboard에서 직접 만들고 인증된 Auth UUID를 sky_admins에 등록. 일반 이메일 가입을 허용할 필요는 없다. 관리자 비밀번호는 사용자만 입력하고 저장소나 채팅에 넣지 않는다.
3. Cloudflare Turnstile 사이트 키를 만들고 saintk3-del.github.io 도메인을 허용한다. Supabase Auth CAPTCHA 보호를 켜고 비밀키는 Dashboard에만 입력한다.
4. config.js에 URL, publishable key, 공개 Turnstile site key 입력. secret/service_role 금지. 실제 테스트를 위해 enabled 설정을 검토한다.
5. 서로 다른 브라우저로 공개 글 읽기, 익명 글/댓글 등록(대기), 비관리자의 승인·조회·삭제 거부, 관리자 로그인·공지·승인·숨김·삭제, 부모 글 숨김 후 댓글 비공개를 검증한 다음 메인 메뉴 연결.
6. 모든 일반 글·댓글은 사전 승인. 공개 조회 RPC는 UID를 제외한다. 차단은 익명 UID 기준이며 우회 가능; 대기 글 정리, 사용량/남용 모니터링, 추가 속도 제한 및 관리자 MFA 등 운영 강화가 필요. 현재 게시글/댓글/관리 목록은 최대 100개 조회 초기판이다.
7. 기존 GitHub 환영 공지는 운영자가 검토하여 새 게시판에 재등록한다. 현재 스키마와 화면 코드는 배포·실제 실행 테스트 전 초안이다.
