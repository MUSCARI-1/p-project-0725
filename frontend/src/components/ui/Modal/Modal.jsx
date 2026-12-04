import { useEffect, useId, useRef } from "react";
import styles from "./Modal.module.css";

const FOCUSABLE =
  'input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

export default function Modal({ isOpen, onClose, title, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const openerRef = useRef(null);
  const isMouseDownOnBackdrop = useRef(false);

  // 열기 / 닫기 + 포커스 이동·복귀
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (isOpen && !dialog.open) {
      openerRef.current = document.activeElement;
      dialog.showModal();
      const first = dialog.querySelector(FOCUSABLE);
      (first ?? dialog).focus();
    } else if (!isOpen && dialog.open) {
      dialog.close();
      const opener = openerRef.current;
      if (opener && opener.isConnected) opener.focus();
      openerRef.current = null;
    }
    return undefined;
  }, [isOpen]);

  // 언마운트될 때 열려 있으면 닫기
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  // 열려 있는 동안 뒤 화면 스크롤 막기
  useEffect(() => {
    if (!isOpen) return undefined;
    const { body, documentElement } = document;
    const prevOverflow = body.style.overflow;
    const prevPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPaddingRight;
    };
  }, [isOpen]);

  // Esc: 브라우저가 알아서 닫지 않고 부모 상태에 맡김
  const handleCancel = (event) => {
    event.preventDefault();
    onClose?.();
  };

  // 어두운 배경을 누를 때만 닫기 (안쪽 내용이 dialog를 꽉 채우므로 target이 dialog면 배경)
  const handleMouseDown = (event) => {
    isMouseDownOnBackdrop.current = event.target === event.currentTarget;
  };
  const handleClick = (event) => {
    if (event.target === event.currentTarget && isMouseDownOnBackdrop.current) {
      onClose?.();
    }
    isMouseDownOnBackdrop.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <div className={styles.content}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        {isOpen && children}
      </div>
    </dialog>
  );
}
