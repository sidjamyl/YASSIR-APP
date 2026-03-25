declare module 'nodemailer' {
  interface SendMailOptions {
    from?: string;
    to?: string | string[];
    cc?: string | string[];
    bcc?: string | string[];
    subject?: string;
    text?: string;
    html?: string;
    [key: string]: any;
  }

  interface TransportOptions {
    host?: string;
    port?: number;
    secure?: boolean;
    auth?: {
      user?: string;
      pass?: string;
    };
    [key: string]: any;
  }

  interface Transporter {
    sendMail(mailOptions: SendMailOptions): Promise<any>;
  }

  function createTransport(options: TransportOptions): Transporter;
  
  // Export using CommonJS style
  const nodemailer: {
    createTransport: typeof createTransport;
  };
  
  export = nodemailer;
}
