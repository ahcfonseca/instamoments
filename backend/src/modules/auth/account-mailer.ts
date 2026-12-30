import { Injectable } from '@nestjs/common';
import { createTransport } from 'nodemailer';

export type Purpose = 'verify-email' | 'reset-password';

@Injectable()
export class AccountMailer {
  private readonly transport = createTransport({
    host: '127.0.0.1',
    port: 1025,
    secure: false,
    ignoreTLS: true,
    connectionTimeout: 3000,
    greetingTimeout: 3000,
    socketTimeout: 5000,
  });
  async send(email: string, purpose: Purpose, token: string) {
    if (process.env.NODE_ENV === 'test') return;
    const verify = purpose === 'verify-email';
    const subject = verify ? 'Verify your email' : 'Reset your password';
    const link = 'http://localhost:3000/' + purpose + '#token=' + token;
    const note =
      'This link expires in ' +
      (verify ? '24 hours' : '30 minutes') +
      '. If you did not request this, you can ignore this message.';
    await this.transport.sendMail({
      from: 'Instamoments <accounts@instamoments.test>',
      to: { address: email, name: '' },
      subject,
      text: subject + '\n' + link + '\n' + note,
      html:
        '<h1>Instamoments</h1><p><a href="' +
        link +
        '">' +
        subject +
        '</a></p><p>' +
        note +
        '</p>',
    });
  }
  async sendPasswordChanged(email: string): Promise<void> {
    if (process.env.NODE_ENV === 'test') return;

    const subject = 'Your password has been changed';

    const message = 'Your Instamoments password was successfully changed.';

    const warning =
      'If you did not make this change, reset your password immediately.';

    const link = 'http://localhost:3000/forgot-password';

    await this.transport.sendMail({
      from: 'Instamoments <accounts@instamoments.test>',
      to: { address: email, name: '' },
      subject,
      text: `${message}\n\n${warning}\n${link}`,
      html: `
      <h1>Instamoments</h1>
      <h2>${subject}</h2>
      <p>${message}</p>
      <p>${warning}</p>
      <p>
        <a href="${link}">Reset your password</a>
      </p>
    `,
    });
  }
}
