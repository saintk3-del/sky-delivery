# 독립형 게시판 V2 — 연결 대기
- 기존 index.html 게시판은 변경하지 않는다. community-v2/index.html 은 연결 전 비활성 상태.
- Firebase 프로젝트 생성 및 Web App 등록. Authentication에서 익명 및 Google 로그인 활성화, Authorized domains에 saintk3-del.github.io 추가.
- Firestore를 잠금 모드로 생성하고 firestore.rules를 검토/게시. 다른 앱의 기존 규칙이 있다면 덮어쓰지 말고 병합.
- 운영자 Google 로그인 계정의 Firebase Auth UID를 확인하고 Firestore 콘솔에서 communityAdmins/{UID} 문서를 생성한다. 해당 컬렉션은 클라이언트에서 쓰기 불가. 비밀번호, OAuth 비밀, 서비스 계정 키를 공개 저장소에 넣지 않는다.
- config.js에 웹 앱 공개 구성값을 넣고 연결 테스트용 환경에서 enabled=true로 설정. Firebase 보안 규칙 에뮬레이터 및 실제 테스트 계정으로 익명 작성(대기), 승인 글 읽기, 권한 없는 승인/삭제 차단, 관리자 로그인 및 승인/숨김/삭제, 댓글 및 차단을 검증한 뒤 팬사이트 메뉴를 새 게시판으로 연결한다.
- 공개 게시글/댓글 모두 사전 승인. 작성자 차단은 익명 UID 기준으로 우회 가능하므로 운영 중 App Check, 남용 제한, 신고 및 삭제 정책을 추가 검토한다. 익명 인증은 팬에게 별도 계정 가입을 요구하지 않는다.
- 현재 목록은 최근 조회 최대 100개 범위의 초기 구현. 실사용 규모가 커지면 페이지네이션, 서버 측 정렬 및 대기열 강화 필요.
- 기존 GitHub 게시판의 환영 공지는 검토 후 운영자가 재등록한다. 이 파일은 설계 및 초기 코드이며 백엔드 연결/실행 테스트 미완료.
