import React, { useEffect, useRef, useState } from 'react';
import {
  deleteUser,
  EmailAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
  sendEmailVerification,
  updatePassword,
  updateProfile,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  deleteUserFirestoreData,
  ensureUserProfile,
  updateUserProfileDoc,
} from '../services/firestoreService';
import { AppRoute, UserSession } from '../types';
import { getFirebaseAuthErrorMessage } from '../utils/firebaseAuthErrors';

interface AccountPageProps {
  session: UserSession | null;
  onNavigate: (route: AppRoute) => void;
  onSessionUpdate: (session: UserSession) => void;
  onAccountDeleted: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  session,
  onNavigate,
  onSessionUpdate,
  onAccountDeleted,
}) => {
  const [name, setName] = useState(session?.name || '김민지');
  const [email, setEmail] = useState(session?.email || 'minji.kim@catbot.kr');

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPwConfirm, setNewPwConfirm] = useState('');
  const [deleteConfirmPw, setDeleteConfirmPw] = useState('');
  const [needsReauthForDelete, setNeedsReauthForDelete] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const firebaseUser = auth.currentUser;
  const hasPasswordProvider = Boolean(
    firebaseUser?.providerData.some((p) => p.providerId === 'password')
  );
  const isGoogleOnly = Boolean(firebaseUser && !hasPasswordProvider);

  useEffect(() => {
    if (session) {
      setName(session.name);
      setEmail(session.email);
    }
  }, [session]);

  const showSaved = (msg: string) => {
    setErrorMsg(null);
    setSavedMsg(msg);
  };

  const showError = (msg: string) => {
    setSavedMsg(null);
    setErrorMsg(msg);
  };

  const handleResendVerification = async () => {
    if (!firebaseUser || isBusy) return;
    setIsBusy(true);
    try {
      await sendEmailVerification(firebaseUser);
      showSaved('이메일 인증 메일을 다시 전송했습니다. 메일함을 확인해 주세요.');
    } catch (error) {
      showError(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!firebaseUser || isBusy) return;
    setIsBusy(true);
    try {
      await reload(firebaseUser);
      const refreshed = auth.currentUser;
      if (refreshed?.emailVerified) {
        await ensureUserProfile(refreshed);
        onSessionUpdate({
          uid: refreshed.uid,
          name: refreshed.displayName || name,
          email: refreshed.email || email,
          emailVerified: true,
          provider: hasPasswordProvider ? 'password' : 'google',
        });
        showSaved('이메일 인증이 확인되어 계정이 동기화되었습니다.');
      } else {
        showError('아직 이메일 인증이 완료되지 않았습니다. 메일의 인증 링크를 클릭해 주세요.');
      }
    } catch (error) {
      showError(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      showError('로그인 후 계정 정보를 수정할 수 있습니다.');
      return;
    }
    if (isBusy) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail.includes('@')) {
      showError('이름과 올바른 이메일 주소를 입력해 주세요.');
      return;
    }

    setIsBusy(true);
    try {
      if (firebaseUser.displayName !== trimmedName) {
        await updateProfile(firebaseUser, { displayName: trimmedName });
      }

      let emailChangeNotice = '';
      if (firebaseUser.email && trimmedEmail !== firebaseUser.email) {
        await verifyBeforeUpdateEmail(firebaseUser, trimmedEmail);
        emailChangeNotice = ' 새 이메일 주소로 확인 메일이 발송되었으며, 인증 완료 후 반영됩니다.';
      }

      if (firebaseUser.emailVerified) {
        await updateUserProfileDoc(
          firebaseUser.uid,
          trimmedName,
          firebaseUser.email || trimmedEmail
        );
      }

      onSessionUpdate({
        uid: firebaseUser.uid,
        name: trimmedName,
        email: firebaseUser.email || trimmedEmail,
        emailVerified: firebaseUser.emailVerified,
        provider: hasPasswordProvider ? 'password' : 'google',
      });

      showSaved(`기본 계정 정보가 저장되었습니다.${emailChangeNotice}`);
    } catch (error) {
      showError(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !firebaseUser.email) {
      showError('로그인 후 비밀번호를 변경할 수 있습니다.');
      return;
    }
    if (!hasPasswordProvider) {
      showError('Google 계정은 Google 계정 설정에서 비밀번호를 관리해 주세요.');
      return;
    }
    if (isBusy) return;

    if (!currentPw) {
      showError('현재 비밀번호를 입력해 주세요.');
      return;
    }
    if (newPw.length < 8) {
      showError('새 비밀번호는 8자 이상 입력해 주세요.');
      return;
    }
    if (newPw !== newPwConfirm) {
      showError('새 비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return;
    }

    setIsBusy(true);
    try {
      const credential = EmailAuthProvider.credential(firebaseUser.email, currentPw);
      await reauthenticateWithCredential(firebaseUser, credential);
      await updatePassword(firebaseUser, newPw);
      setCurrentPw('');
      setNewPw('');
      setNewPwConfirm('');
      showSaved('비밀번호가 성공적으로 변경되었습니다.');
    } catch (error) {
      showError(getFirebaseAuthErrorMessage(error));
    } finally {
      setIsBusy(false);
    }
  };

  const openDeleteModal = () => {
    if (!firebaseUser) {
      showError('로그인 후 회원 탈퇴를 진행할 수 있습니다.');
      return;
    }
    setNeedsReauthForDelete(false);
    setDeleteConfirmPw('');
    dialogRef.current?.showModal();
  };

  const closeDeleteModal = () => {
    setNeedsReauthForDelete(false);
    setDeleteConfirmPw('');
    dialogRef.current?.close();
  };

  const confirmDelete = async () => {
    if (!firebaseUser || isBusy) return;
    setIsBusy(true);
    try {
      if (needsReauthForDelete) {
        if (hasPasswordProvider && firebaseUser.email) {
          if (!deleteConfirmPw) {
            setIsBusy(false);
            return;
          }
          const cred = EmailAuthProvider.credential(firebaseUser.email, deleteConfirmPw);
          await reauthenticateWithCredential(firebaseUser, cred);
        } else {
          await reauthenticateWithPopup(firebaseUser, googleProvider);
        }
      }

      if (firebaseUser.emailVerified) {
        await deleteUserFirestoreData(firebaseUser.uid);
      }
      await deleteUser(firebaseUser);
      dialogRef.current?.close();
      onAccountDeleted();
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/requires-recent-login') {
        setNeedsReauthForDelete(true);
      } else {
        dialogRef.current?.close();
        showError(getFirebaseAuthErrorMessage(error));
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <>
      <main className="flex-1 max-w-2xl w-full mx-auto px-page-margin py-10 flex flex-col gap-8">
        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-dark-on-surface">
            계정 관리
          </h1>
          <p className="font-body text-body-md text-dark-on-surface-variant">
            개인 계정 정보를 확인하고 수정하거나 회원 탈퇴를 진행할 수 있습니다.
          </p>
        </div>

        {!session && (
          <div className="px-4 py-3.5 rounded bg-dark-surface-container border border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <span className="font-body text-body-md text-dark-on-surface-variant">
              로그인하면 개인 계정 정보를 수정하고 상담 내역을 저장할 수 있습니다.
            </span>
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="catbot-uiverse-btn catbot-uiverse-btn--sm"
            >
              <span className="font-label text-label-lg">로그인하기</span>
            </button>
          </div>
        )}

        {session && !session.emailVerified && (
          <div className="px-4 py-3.5 rounded bg-dark-surface-container border border-dark-outline-variant flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-md text-dark-on-surface">
                이메일 인증 대기 중
              </span>
              <span className="font-body text-body-sm text-dark-on-surface-variant">
                이메일 인증을 완료하면 상담 내역과 프로필이 클라우드에 안전하게 동기화됩니다.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleResendVerification}
                className="catbot-uiverse-btn catbot-uiverse-btn--sm"
              >
                <span className="font-label text-label-md">인증 메일 발송</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={handleRefreshVerification}
                className="catbot-uiverse-btn catbot-uiverse-btn--sm"
              >
                <span className="font-label text-label-md">인증 확인</span>
              </button>
            </div>
          </div>
        )}

        {/* Feedback Banner */}
        {savedMsg && (
          <div
            id="save-feedback"
            role="status"
            className="px-4 py-3 rounded bg-dark-secondary-container text-dark-on-secondary-container flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              check_circle
            </span>
            <span className="font-body text-body-md">{savedMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            id="account-error"
            role="alert"
            className="px-4 py-3 rounded bg-dark-error-container text-dark-on-error-container flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              error
            </span>
            <span className="font-body text-body-md">{errorMsg}</span>
          </div>
        )}

        {/* Section 1: Basic Info */}
        <article className="p-6 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-5">
          <header className="flex flex-col gap-1 pb-3 border-b border-dark-outline-variant">
            <h2 className="font-title text-headline-sm text-dark-on-surface">기본 정보</h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              등록된 이름과 이메일 주소를 관리합니다.
            </p>
          </header>

          <form
            id="profile-form"
            onSubmit={handleProfileSubmit}
            className="flex flex-col gap-4"
            noValidate
          >
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">이름</span>
              <input
                id="account-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!session || isBusy}
                required
                className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change disabled:opacity-60"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">이메일</span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-title-md text-dark-on-surface-variant absolute left-3 pointer-events-none"
                >
                  mail
                </span>
                <input
                  id="account-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!session || isGoogleOnly || isBusy}
                  required
                  inputMode="email"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change disabled:opacity-60"
                />
              </div>
              {isGoogleOnly && (
                <span className="font-body text-body-sm text-dark-on-surface-variant">
                  Google 계정의 이메일은 Google 계정 설정에서 관리됩니다.
                </span>
              )}
            </label>

            <div className="pt-2 flex justify-end">
              <button type="submit" disabled={!session || isBusy} className="catbot-uiverse-btn">
                <span className="font-label text-label-lg">정보 저장하기</span>
              </button>
            </div>
          </form>
        </article>

        {/* Section 2: Password Update */}
        <article className="p-6 rounded bg-dark-surface-container-lowest border border-dark-outline-variant flex flex-col gap-5">
          <header className="flex flex-col gap-1 pb-3 border-b border-dark-outline-variant">
            <h2 className="font-title text-headline-sm text-dark-on-surface">비밀번호 변경</h2>
            <p className="font-body text-body-sm text-dark-on-surface-variant">
              {isGoogleOnly
                ? 'Google 계정으로 로그인한 상태입니다. 비밀번호는 Google 계정에서 관리됩니다.'
                : '계정 보안을 위해 주기적으로 비밀번호를 변경할 수 있습니다.'}
            </p>
          </header>

          <form
            id="password-form"
            onSubmit={handlePasswordSubmit}
            className="flex flex-col gap-4"
            noValidate
          >
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-dark-on-surface">현재 비밀번호</span>
              <input
                id="current-pw"
                type="password"
                required
                disabled={!session || isGoogleOnly || isBusy}
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                placeholder="현재 비밀번호를 입력해 주세요"
                autoComplete="current-password"
                className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change disabled:opacity-60"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-dark-on-surface">새 비밀번호</span>
                <input
                  id="new-pw"
                  type="password"
                  required
                  disabled={!session || isGoogleOnly || isBusy}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="8자 이상 입력"
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change disabled:opacity-60"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-dark-on-surface">
                  새 비밀번호 확인
                </span>
                <input
                  id="new-pw-confirm"
                  type="password"
                  required
                  disabled={!session || isGoogleOnly || isBusy}
                  value={newPwConfirm}
                  onChange={(e) => setNewPwConfirm(e.target.value)}
                  placeholder="한 번 더 입력"
                  autoComplete="new-password"
                  className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary transition-colors duration-state-change disabled:opacity-60"
                />
              </label>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={!session || isGoogleOnly || isBusy}
                className="catbot-uiverse-btn"
              >
                <span className="font-label text-label-lg">비밀번호 변경하기</span>
              </button>
            </div>
          </form>
        </article>

        {/* Section 3: Account Deletion */}
        <article className="p-6 rounded bg-dark-surface-container-lowest border border-dark-error/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-title text-title-md text-dark-error">회원 탈퇴</h2>
            <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
              탈퇴 시 계정 정보는 영구 삭제되며 복구할 수 없습니다.
            </p>
          </div>

          <button
            id="open-delete-modal"
            type="button"
            disabled={!session || isBusy}
            onClick={openDeleteModal}
            className="shrink-0 catbot-uiverse-btn"
          >
            <span className="font-label text-label-lg">회원 탈퇴하기</span>
          </button>
        </article>
      </main>

      {/* Account Deletion Alert Modal */}
      <dialog
        ref={dialogRef}
        id="delete-account-dialog"
        role="alertdialog"
        aria-labelledby="modal-alert-01-title"
        aria-describedby="modal-alert-01-body"
        className="m-auto w-full max-w-md rounded bg-dark-surface-container-lowest border border-dark-outline-variant p-6 text-dark-on-surface backdrop:bg-dark-inverse-surface/50"
      >
        <header className="mb-3">
          <h2 id="modal-alert-01-title" className="font-title text-headline-sm text-dark-on-surface">
            정말 탈퇴하시겠습니까?
          </h2>
        </header>

        <div id="modal-alert-01-body" className="mb-6 flex flex-col gap-4">
          <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
            회원 탈퇴를 진행하면 계정 정보와 이용 내역이 삭제되며, 삭제된 계정은 복구할 수 없습니다.
          </p>

          {needsReauthForDelete && (
            <div className="flex flex-col gap-2 pt-2 border-t border-dark-outline-variant">
              <p className="font-body text-body-sm text-dark-on-surface">
                {hasPasswordProvider
                  ? '본인 확인을 위해 현재 비밀번호를 입력한 뒤 다시 탈퇴를 진행해 주세요.'
                  : '본인 확인을 위해 Google 계정 재인증 창이 열립니다.'}
              </p>
              {hasPasswordProvider && (
                <input
                  type="password"
                  value={deleteConfirmPw}
                  onChange={(e) => setDeleteConfirmPw(e.target.value)}
                  placeholder="현재 비밀번호 입력"
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 rounded-md bg-dark-surface-container-lowest border border-dark-outline-variant text-dark-on-surface placeholder:text-dark-on-surface-variant/60 font-body text-body-md focus:outline-none focus:border-dark-primary focus:ring-1 focus:ring-dark-primary"
                />
              )}
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-3">
          <button
            id="cancel-delete-btn"
            type="button"
            disabled={isBusy}
            onClick={closeDeleteModal}
            className="catbot-uiverse-btn catbot-uiverse-btn--sm"
          >
            <span className="font-label text-label-lg">취소</span>
          </button>
          <button
            id="confirm-delete-btn"
            type="button"
            disabled={isBusy}
            onClick={confirmDelete}
            className="catbot-uiverse-btn catbot-uiverse-btn--sm"
          >
            <span className="font-label text-label-lg">
              {needsReauthForDelete ? '재인증 후 탈퇴하기' : '회원 탈퇴하기'}
            </span>
          </button>
        </footer>
      </dialog>
    </>
  );
};
