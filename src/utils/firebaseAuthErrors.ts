export function getFirebaseAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return '올바른 이메일 주소를 입력해 주세요.';
    case 'auth/user-disabled':
      return '비활성화된 계정입니다. 관리자에게 문의해 주세요.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return '이메일 또는 비밀번호가 일치하지 않습니다.';
    case 'auth/email-already-in-use':
      return '이미 가입된 이메일 주소입니다. 로그인을 진행해 주세요.';
    case 'auth/weak-password':
      return '비밀번호는 8자 이상으로 안전하게 설정해 주세요.';
    case 'auth/too-many-requests':
      return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    case 'auth/network-request-failed':
      return '네트워크 연결이 원활하지 않습니다. 인터넷 연결을 확인해 주세요.';
    case 'auth/popup-closed-by-user':
      return 'Google 로그인 창이 닫혔습니다. 다시 시도해 주세요.';
    case 'auth/cancelled-popup-request':
      return '이미 로그인 창이 열려 있습니다. 창에서 로그인을 완료해 주세요.';
    case 'auth/popup-blocked':
      return '브라우저에서 팝업이 차단되었습니다. 팝업 차단을 해제한 뒤 다시 시도해 주세요.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Firebase 콘솔(Authentication > Sign-in method)에서 이메일/비밀번호 로그인 제공업체를 먼저 활성화해 주세요.';
    case 'auth/unauthorized-domain':
      return '현재 도메인이 Firebase Authentication 승인된 도메인에 등록되어 있지 않습니다.';
    case 'auth/account-exists-with-different-credential':
      return '이미 다른 로그인 방식으로 등록된 이메일입니다. 기존 로그인 방식을 이용해 주세요.';
    case 'auth/requires-recent-login':
      return '보안을 위해 최근 로그인 인증이 필요합니다. 다시 로그인한 뒤 시도해 주세요.';
    default:
      if (error instanceof Error && error.message) {
        return `인증 처리 중 오류가 발생했습니다: ${error.message}`;
      }
      return '인증 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.';
  }
}
