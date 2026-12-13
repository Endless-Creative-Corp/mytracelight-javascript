import * as MyTraceLight from '@mytracelight/node';
import mysql from 'mysql';

const connection = mysql.createConnection({
  port: Number(process.env.MYSQL_PORT),
  user: 'root',
  password: 'docker',
});

connection.connect(function (err) {
  if (err) {
    return;
  }
});

MyTraceLight.startSpanManual(
  {
    op: 'transaction',
    name: 'Test Transaction',
  },
  span => {
    connection.query('SELECT 1 + 1 AS solution', function () {
      connection.query('SELECT NOW()', ['1', '2'], () => {
        span.end();
        connection.end();
      });
    });
  },
);
