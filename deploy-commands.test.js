const { buildSlashCommands } = require('./deploy-commands');

describe('buildSlashCommands', () => {
  test('excludes commands without a supported handler', () => {
    const { commands, unsupportedCommands } = buildSlashCommands([
      { name: '지원중', description: '지원되는 명령어', reply: '응답' },
      { name: '랜덤작명', description: '구현되지 않은 명령어' },
    ], []);

    expect(commands.map(command => command.name)).toEqual(['지원중']);
    expect(unsupportedCommands).toEqual(['랜덤작명']);
  });

  test('builds each implemented interactive command', () => {
    const { commands, unsupportedCommands } = buildSlashCommands([
      { name: '샬레당번추첨', description: '당번 추첨' },
      { name: '알람등록', description: '알람 등록' },
      { name: '캘린더', description: '캘린더' },
    ], [{ name: '학교', value: '학교' }]);

    expect(commands.map(command => command.name)).toEqual([
      '샬레당번추첨',
      '알람등록',
      '캘린더',
    ]);
    expect(unsupportedCommands).toEqual([]);
  });
});
