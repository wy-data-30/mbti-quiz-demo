import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DIMENSION_ORDER,
  validateQuestions,
  validateResults
} from '../src/utils/validateQuestions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const questionsPath = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.join(rootDir, 'public', 'questions.json');
const resultsPath = path.join(rootDir, 'public', 'results.json');

function readJson(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`找不到文件：${filePath}`);
  }
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw);
}

let hasError = false;

console.log('==============================================');
console.log('  MBTI 题库与结果配置校验脚本');
console.log('==============================================');

try {
  const questions = readJson(questionsPath);
  const report = validateQuestions(questions);

  console.log(`\n[题库文件] ${path.relative(rootDir, questionsPath)}`);
  console.log(`总题量：${report.total} 题\n`);

  console.log('维度分布明细：');
  for (const dim of DIMENSION_ORDER) {
    const s = report.summary[dim];
    const balanced = s.positive === s.negative ? '对称 ✓' : '不对称 ✕';
    console.log(
      `  ${dim} (${s.name}) | 总计 ${String(s.total).padStart(2, ' ')} 题 | ` +
      `${s.firstPole}(+1): ${String(s.positive).padStart(2, ' ')} | ` +
      `${s.secondPole}(-1): ${String(s.negative).padStart(2, ' ')} | ${balanced}`
    );
  }

  console.log(`\n四维题量均等：${report.isDimensionCountEqual ? '通过 ✓' : '失败 ✕'}`);
  console.log(`正反向题对称：${report.isDirectionBalanced ? '通过 ✓' : '失败 ✕'}`);

  if (report.warnings.length > 0) {
    console.log('\n[提示]');
    report.warnings.forEach((w) => console.log(`  ! ${w}`));
  }

  if (!report.valid) {
    hasError = true;
    console.error('\n[题库校验失败]');
    report.errors.forEach((e) => console.error(`  ✕ ${e}`));
  }
} catch (err) {
  hasError = true;
  console.error(`\n[读取题库失败] ${err.message}`);
}

if (fs.existsSync(resultsPath)) {
  try {
    const results = readJson(resultsPath);
    const resReport = validateResults(results);
    console.log(`\n[结果配置] ${path.relative(rootDir, resultsPath)}`);
    if (resReport.valid) {
      console.log('16 型人格说明与必填字段（含八维功能栈、反差画像、压力状态）校验：通过 ✓');
    } else {
      hasError = true;
      console.error('16 型结果配置校验失败：');
      resReport.errors.forEach((e) => console.error(`  ✕ ${e}`));
    }
  } catch (err) {
    hasError = true;
    console.error(`\n[读取结果配置失败] ${err.message}`);
  }
}

console.log('\n==============================================');
if (hasError) {
  console.error('校验未通过，请根据上方提示修正 JSON 数据。');
  process.exit(1);
} else {
  console.log('全部校验通过！题库与 16 型结果配置状态正常。');
  process.exit(0);
}
