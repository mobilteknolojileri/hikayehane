import { createReportError, reportError } from './report-error';

const throwingToString = {
  toString(): string {
    throw new Error('toString failed');
  },
};

const oddInputs: readonly unknown[] = [
  new Error('boom'),
  'plain string',
  null,
  undefined,
  throwingToString,
];

describe('createReportError', () => {
  it('logs the error in development', () => {
    const log = jest.fn();
    const error = new Error('boom');

    createReportError(true, log)(error);

    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(expect.any(String), error);
  });

  it('stays silent outside development', () => {
    const log = jest.fn();

    createReportError(false, log)(new Error('boom'));

    expect(log).not.toHaveBeenCalled();
  });

  it.each(oddInputs)('never throws for %p, even when formatting fails', (input) => {
    const formattingLog = (...data: unknown[]): void => {
      data.forEach((item) => String(item));
    };

    expect(() => {
      createReportError(true, formattingLog)(input);
    }).not.toThrow();
    expect(() => {
      createReportError(false, formattingLog)(input);
    }).not.toThrow();
  });

  it('never throws when the log function itself throws', () => {
    const log = jest.fn(() => {
      throw new Error('log failed');
    });

    expect(() => {
      createReportError(true, log)(new Error('boom'));
    }).not.toThrow();
    expect(log).toHaveBeenCalledTimes(1);
  });
});

describe('reportError', () => {
  it('logs through console.error in the Jest development build', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new Error('boom');

    reportError(error);

    expect(spy).toHaveBeenCalledWith(expect.any(String), error);
  });
});
