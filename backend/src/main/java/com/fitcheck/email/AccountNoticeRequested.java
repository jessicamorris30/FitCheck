package com.fitcheck.email;

/** "Email this person about what an admin did to their account", sent after the change is saved. */
public record AccountNoticeRequested(String email, EmailSender.AccountNotice notice) {
}
