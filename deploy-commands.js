require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');
const { loadAllSchoolsDataFromMongo } = require('./src/utils/loadAllSchoolsData');
const { closeMongo, getCollection } = require('./src/utils/mongoConnection');

function buildSlashCommand(cmd, schoolChoices) {
  if (typeof cmd.reply === 'string' && cmd.reply.length > 0) {
    return new SlashCommandBuilder()
      .setName(cmd.name)
      .setDescription(cmd.description)
      .toJSON();
  }

  if (cmd.name === "샬레당번추첨") {
    return new SlashCommandBuilder()
      .setName(cmd.name)
      .setDescription(cmd.description)
      .addStringOption(option =>
        option.setName('학교')
          .setDescription('학교 선택')
          .setRequired(false)
          .addChoices(...schoolChoices)
      )
      .toJSON();
  }

  if (cmd.name === "알람등록") {
    return new SlashCommandBuilder()
      .setName(cmd.name)
      .setDescription(cmd.description)
      .addChannelOption(option =>
        option.setName('채널')
          .setDescription('알람을 받을 채널을 선택하세요.')
          .setRequired(true)
      )
      .toJSON();
  }

  if (cmd.name === "캘린더") {
    return new SlashCommandBuilder()
      .setName(cmd.name)
      .setDescription(cmd.description)
      .addIntegerOption(option =>
        option.setName('년도')
          .setDescription('연도를 입력하세요 (기본: 현재 년도)')
          .setRequired(false)
          .setMinValue(2020)
          .setMaxValue(2030)
      )
      .addIntegerOption(option =>
        option.setName('월')
          .setDescription('월을 입력하세요 (기본: 현재 월)')
          .setRequired(false)
          .setMinValue(1)
          .setMaxValue(12)
      )
      .toJSON();
  }

  return null;
}

function buildSlashCommands(commandsData, schoolChoices) {
  const commands = [];
  const unsupportedCommands = [];

  for (const cmd of commandsData) {
    const command = buildSlashCommand(cmd, schoolChoices);
    if (command) {
      commands.push(command);
    } else {
      unsupportedCommands.push(cmd.name);
    }
  }

  return { commands, unsupportedCommands };
}

async function deployCommands() {
  const rest = new REST().setToken(process.env.TOKEN);
  let exitCode = 0;
  try {
    // MongoDB에서 명령어 데이터 불러오기
    const commandsCollection = await getCollection('commands');
    const commandsData = await commandsCollection.find({}).toArray();
    console.log(`📋 MongoDB에서 ${commandsData.length}개의 명령어를 불러왔습니다.`);

    const studentsData = await loadAllSchoolsDataFromMongo();

    const schools = studentsData.map(school => ({
        name: school.school,
        value: school.school
    }));
    const schoolChoices = [...new Map(schools.map(school => [school.name, school])).values()];

    const { commands, unsupportedCommands } = buildSlashCommands(commandsData, schoolChoices);
    if (unsupportedCommands.length > 0) {
      console.warn(
        `⚠️ 지원하지 않는 명령어 ${unsupportedCommands.length}개를 등록에서 제외했습니다: ${unsupportedCommands.join(', ')}`
      );
    }

    console.log('명령어 등록 중...');
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands },
    );
    console.log('명령어 등록 완료!');
  } catch (error) {
    console.error(error);
    exitCode = 1;
  } finally {
    await closeMongo();
    if (typeof rest.destroy === 'function') {
      await rest.destroy();
    }
  }
  process.exitCode = exitCode;
}

if (require.main === module) {
  deployCommands();
}

module.exports = { buildSlashCommand, buildSlashCommands, deployCommands };