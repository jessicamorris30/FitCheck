package com.fitcheck.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends the account notices for admin actions (suspended, restored, deleted). Like the other
 * emails: only after the change is saved (so nobody is told about something that then failed),
 * and on a background thread (so the admin page doesn't wait for the mail server).
 */
@Component
public class AccountNoticeEmailListener {

    private static final Logger log = LoggerFactory.getLogger(AccountNoticeEmailListener.class);

    private final EmailSender emailSender;

    public AccountNoticeEmailListener(EmailSender emailSender) {
        this.emailSender = emailSender;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onAccountNotice(AccountNoticeRequested event) {
        try {
            emailSender.sendAccountNotice(event.email(), event.notice());
            log.info("Sent account notice {} to {}", event.notice(), event.email());
        } catch (RuntimeException e) {
            log.error("Failed to send account notice {} to {}", event.notice(), event.email(), e);
        }
    }
}
