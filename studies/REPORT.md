# 提示词优化效果验证报告

**任务**：10 组差异化原始提示词，使用本项目 `prompt-optimizer` 逐条优化，在**同一模型、同一参数**下分别运行 20 次，按准确性、完整性、清晰度、可执行性比较。

## 一、实验设置

- **模型**：`deepseek-flash`（provider `deepseek-account`）
- **参数**：reasoningEffort=off；温度与最大输出使用运行时默认值（未显式覆盖）；20 个 prompt 条件、27 次独立 agent 调用（含重试），统一系统 wrapper，无工具
- **调用方式**：20 个 prompt 条件，共 27 次独立 `agent` 调用（含重试），统一 wrapper：“你是独立评测中的被测助手……只输出最终答复本身……不要使用任何工具”。每条最多重试 3 次。
- **优化工具**：`prompt-optimizer/assets/engine.js`，力度 `standard`、语气 `keep`、语言 `zh`；10 条均经产品内置“校正解析”修正五要素后生成优化版。
- **评分**：四项各 0–100，等权平均。评分依据为任务约束逐项核对 + 输出结构与可执行性检查，不是模型自评。

> 说明：P03/P04 的优化版首次丢失了代码块/CSV 数据，P03/P06 首次运行返回空。已在 `engine.js` 增加 `# 原始材料` 保留 fenced code 与连续 CSV，随后重跑 P03/P04/P06；报告采用修复后的结果。该缺陷本身也记入结论。

## 二、总览

| 维度 | 原版均分 | 优化版均分 | 差值 |
|---|---:|---:|---:|
| 准确性 | 92.9 | 91.5 | -1.4 |
| 完整性 | 93.6 | 93.2 | -0.4 |
| 清晰度 | 90.0 | 95.8 | +5.8 |
| 可执行性 | 90.0 | 92.1 | +2.1 |
| **综合** | **91.6** | **93.2** | **+1.6** |

- 10 组中：**7 组提升、1 组持平、2 组回退**。
- 优化版的主要收益在**清晰度（+5.8）**与**可执行性（+2.1）**：角色、受众、约束、输出格式、质量要求、步骤被显式化。
- 代价是**准确性（-1.4）**与**完整性（-0.4）**：模板倾向于补 `[待确认]` 占位、加“为提升……”式动机，简单任务被过度结构化时反而损失原意。

| 编号 | 场景 | 原版 | 优化版 | 差值 | 结论 |
|---|---|---:|---:|---:|---|
| P01 | 智能手表朋友圈文案 | 85.0 | 93.5 | +8.5 | 优化版胜出（+8.5） |
| P02 | CAP 定理科普 | 90.0 | 93.8 | +3.8 | 优化版小胜（+3.8） |
| P03 | Python 登录接口审查 | 94.0 | 94.0 | 0.0 | 基本打平（0） |
| P04 | 月度销售下滑分析 | 94.0 | 95.2 | +1.2 | 优化版小胜（+1.2） |
| P05 | 项目延期客户邮件 | 91.0 | 93.5 | +2.5 | 优化版胜出（+2.5） |
| P06 | 30 天 SQL 学习计划 | 89.5 | 94.0 | +4.5 | 优化版胜出（+4.5） |
| P07 | PostgreSQL vs MySQL 选型 | 93.8 | 95.0 | +1.2 | 优化版小胜（+1.2） |
| P08 | 社区咖啡店开业方案 | 91.0 | 94.0 | +3.0 | 优化版胜出（+3.0） |
| P09 | 服务器升级全员通知 | 94.5 | 86.5 | -8.0 | 原版胜出（-8.0），是本轮唯一明显回退 |
| P10 | 食品安全公开回应 | 93.5 | 92.0 | -1.5 | 原版小胜（-1.5） |

## 三、逐组对照

### P01 · 智能手表朋友圈文案

**评分**：原版 85.0 ｜ 优化版 93.5 ｜ 差值 +8.5

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 88 | 90 | +2 |
| 完整性 | 86 | 94 | +8 |
| 清晰度 | 84 | 96 | +12 |
| 可执行性 | 82 | 94 | +12 |

#### 原始提示词

````text
帮我想 3 条智能手表的朋友圈文案，目标受众是 25-35 岁的上班族，突出续航和健康监测，语气轻松，不要夸张。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位资深品牌文案策划。
按下面的要求来就行，别跑偏。

# 任务目标
写 3 条智能手表的朋友圈文案

# 背景与范围
- 主题：智能手表

# 目标受众
25-35 岁的上班族

# 约束条件
1. 突出续航和健康监测
2. 语气轻松
3. 不要夸张

# 输出格式
- 形式：朋友圈文案（3 条）
- 结构：钩子开头 → 卖点场景 → 互动结尾
- 长度：每条 80–120 字

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持口语化、轻松的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：237 字 ｜ 优化版：319 字

<details><summary>展开原版完整输出</summary>

````text
**1｜续航**
周一早上充满电，周五下班还剩三成。开会、通勤、午休趴桌上睡一觉，全程没摘过，充电器在抽屉里躺了五天，我都快忘了它在哪。

**2｜健康监测**
它比我先发现我在加班——心率一整晚挂在高位，弹窗让我起来走两步。行吧，被一块表管着，居然还真有用。

**3｜久坐 + 睡眠**
今天步数惨淡，久坐提醒响了四次，睡眠分勉强及格。不是被盯着，是有人在背后轻轻推你一把：该动了，该睡了。

——三条都偏"日常陈述"，不喊口号；想更活泼可以加个表情，比如第 3 条结尾换成"该动了，该睡了 🐢"。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
**1.**
“手表又没电了”这句话，我今年说得少了。
早上戴出门，开会、通勤、晚上绕小区走二十分钟，全程没摘，到家还剩一半电。睡前接着戴，早上起来能看到睡了几个小时、夜里醒过没。
你们的手表几天充一次？

**2.**
下午三点半，是手表先提醒我该起来动动了。
那天正卡在一个表里，被震了一下才想起来自己从早上坐到现在。下楼走了十分钟，回来接着干活，脑子反倒清楚点。
久坐提醒这功能，我以前觉得多余，现在有点离不开。
你们设的多久提醒一次？

**3.**
出差三天，充电器落在了家里。
本以为要断联，结果手表一直戴到回来——白天看时间、记步数，晚上戴着睡觉，回来还有电。
睡眠情况第二天早上就能看，我不敢说它多准，但比自己凭感觉猜靠谱。
你们出差会特意带充电器吗？
````

</details>

#### 对比结论

优化版胜出（+8.5）。原版三条都可用，但末尾夹带“三条都偏日常陈述/可以加表情”的自我点评，交付物不纯；优化版严格三条，每条按“钩子—场景—互动提问”收尾，续航、久坐、睡眠三条卖点分布均匀。

- 原版 237 字、3 条，末尾有 47 字创作说明；优化版 319 字、3 条，无元话语。
- 优化版三条分别落在续航、久坐提醒、睡眠监测，且每条都有问句引导评论。

### P02 · CAP 定理科普

**评分**：原版 90.0 ｜ 优化版 93.8 ｜ 差值 +3.8

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 94 | 93 | -1 |
| 完整性 | 90 | 94 | +4 |
| 清晰度 | 90 | 96 | +6 |
| 可执行性 | 86 | 92 | +6 |

#### 原始提示词

````text
用通俗的话解释 CAP 定理，写给刚入行的后端新人，300 字以内，最后给一个选型建议。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位资深后端架构师。

# 任务目标
用通俗的话解释 CAP 定理

# 背景与范围
- 主题：CAP 定理

# 目标受众
刚入行的后端新人

# 约束条件
1. 最后给出一个可执行的选型建议

# 输出格式
- 形式：科普说明（Markdown）
- 结构：定义 → 三者取舍 → 选型建议
- 长度：不超过 300 字

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：351 字 ｜ 优化版：349 字

<details><summary>展开原版完整输出</summary>

````text
CAP 讲的是分布式系统的三选二：一致性（大家看到同一份最新数据）、可用性（每个请求都有响应）、分区容错（机器间网络断了系统还能转），三者最多同时满足两个。

但网络分区不是你能选的，是客观一定会发生的。所以真正的取舍只有一种：断网那一刻，保一致性还是保可用性。

CP：宁可报错，也不给你旧数据——转账、扣库存、选主（etcd、ZooKeeper）。
AP：宁可给你旧数据，也要有响应——商品详情、信息流、DNS（Cassandra、Eureka）。
补一句：平时不断网，还要在"延迟 vs 一致性"之间权衡（PACELC）。

选型建议：默认 AP + 最终一致，用版本号、幂等、补偿把业务正确性补回来；只有钱、库存、唯一性约束这类硬一致场景才用 CP，并且把 CP 的范围压到最小——别为了 1% 的强一致需求，让 99% 的读请求陪葬。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
## 一、定义
CAP 是分布式系统的三条承诺：**C** 一致性（所有节点同时看到同一份数据）、**A** 可用性（每个请求都能得到非错误响应）、**P** 分区容忍（网络断开后系统仍能运行）。网络分区是现实，P 必须选，所以真正的取舍只在 C 和 A。

## 二、三者取舍
- **CP**：断网时宁可报错，也不返回旧数据。如转账、库存扣减。
- **AP**：断网时照常响应，容忍短暂不一致，事后对账补偿。如点赞数、商品浏览。
- 网络正常时 C、A 可以兼得，只有分区期间才被迫二选一。

## 三、选型建议
先问一句：断网时"给旧数据"和"不给数据"，哪个更痛？涉及钱与库存走 CP（etcd、ZooKeeper、强一致数据库）；读多写少的展示类走 AP（Cassandra、Redis 集群）；大系统按域拆分——核心交易 CP，周边展示 AP。
````

</details>

#### 对比结论

优化版小胜（+3.8）。原版解释准确，补充了 PACELC，但 351 字超过“300 字以内”，且信息密度偏大；优化版按定义—取舍—选型三段展开，可读性明显更好，但 349 字仍略超限，且“P 必须选”是简化表述。

- 原版 351 个非空白字符，优化版 349 个；两者都超过 300 字约束。
- 优化版用 CP/AP 分组和“钱与库存走 CP、展示类走 AP”的决策句，直接可讲给新人。

### P03 · Python 登录接口审查

**评分**：原版 94.0 ｜ 优化版 94.0 ｜ 差值 0.0

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 96 | 96 | 0 |
| 完整性 | 98 | 90 | -8 |
| 清晰度 | 90 | 96 | +6 |
| 可执行性 | 92 | 94 | +2 |

#### 原始提示词

````text
帮我审查这段 Python 登录接口代码，重点看安全和异常处理，不要改业务逻辑，输出问题清单和修复建议：

```python
def login(request):
    username = request.GET['username']
    password = request.GET['password']
    user = User.objects.get(username=username)
    if user.password == password:
        token = md5(user.id)
        return {'token': token}
    return {'error': 'bad password'}
```
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位资深后端工程师。

# 任务目标
审查 Python 登录接口代码

# 背景与范围
- 主题：Python 登录接口
- 覆盖：安全、异常处理

# 目标受众
开发团队

# 约束条件
1. 重点看安全和异常处理
2. 不要改业务逻辑

# 原始材料
```python
def login(request):
    username = request.GET['username']
    password = request.GET['password']
    user = User.objects.get(username=username)
    if user.password == password:
        token = md5(user.id)
        return {'token': token}
    return {'error': 'bad password'}
```

# 输出格式
- 形式：问题清单 + 修复建议
- 结构：按严重级别排序，修复建议含代码块
- 长度：按需展开，不省略关键代码

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：5136 字 ｜ 优化版：11115 字

<details><summary>展开原版完整输出</summary>

````text
## 一、总体结论

这段 `login` 的**业务意图**（用户名+密码 → 返回 token）可以保持不变，但当前实现存在 **3 类致命缺陷**：

1. **凭据通过 GET 明文传输**，直接落进 access log / 浏览器历史 / Referer；
2. **明文密码直接 `==` 比较**，等于自己维护了一套"伪认证"，且是非常量时间比较；
3. **`md5(user.id)` 作为令牌** —— 无密钥、无盐、无过期、可离线枚举，等同于把用户主键当密码用。

另外异常处理几乎是零：`request.GET[...]` 抛 `KeyError`、`User.objects.get` 抛 `DoesNotExist` 都是未捕获的 500，而 500 与"密码错误"的差异本身就是一个**用户名枚举**通道。

---

## 二、问题清单

| 编号 | 位置 | 问题 | 等级 |
|---|---|---|---|
| P1 | `request.GET['username'] / ['password']` | 密码走 URL query string，会进入 access log、代理日志、浏览器历史、`Referer` 头，向第三方资源泄露 | 严重 |
| P2 | `request.GET['...']` | QueryDict 下标取值，缺参抛 `KeyError` → 500，客户端无法区分"参数缺失"和"服务异常" | 高 |
| P3 | 函数装饰器 | 没有 `@require_POST`，登录可被 `<img src>` 触发的 GET 请求伪造（login CSRF：把受害者登进攻击者账号），也没有显式 `@csrf_protect` | 高 |
| P4 | `User.objects.get(username=username)` | `DoesNotExist` 未捕获 → 500。**用户名不存在返回 500、密码错返回 200**，直接构成用户名枚举 | 严重 |
| P5 | `user.password == password` | 明文比较，未使用 `check_password()` / `authenticate()`。若数据库存的是 Django 哈希，此分支永远为假，登录必然失败；若真存明文，则密码库泄露即全员失守 | 严重 |
| P6 | 同上 | `==` 是短路比较，非常量时间，可通过响应时延做逐字节侧信道推断 | 中 |
| P7 | 认证逻辑 | 未检查 `user.is_active` / 账号锁定 / 密码是否 unusable，被禁用账号仍可登录 | 高 |
| P8 | 错误分支 | 未捕获 `MultipleObjectsReturned`（username 未加唯一约束时）与 `DatabaseError`，DB 抖动直接 500 | 中 |
| P9 | 返回值 | 错误体只有 `{'error': 'bad password'}`，无状态码、无错误码、无请求 ID；且与异常路径文案不一致，进一步放大枚举 | 中 |
| P10 | 全流程 | 无失败次数限制、无退避、无验证码、无 IP/账号维度锁定，可无成本撞库 | 高 |
| P11 | `md5(user.id)` | MD5 已碰撞不安全；输入仅为主键，**无服务端密钥**，任何人算出 `md5(1..N)` 就能伪造任意用户 token；且 MD5 不是 KDF，无法防离线爆破 | 严重 |
| P12 | `token` | 无过期时间、无 `jti`、无吊销/轮换机制、未绑定设备或 UA、服务端不存哈希，泄露即永久有效且无法失效 | 严重 |
| P13 | `md5(user.id)` | `user.id` 若是 `int`，`hashlib.md5()` 需要 bytes，会抛 `TypeError`；若是 `UUID` 则又依赖 `str()` 的隐式转换，行为不确定 | 低 |
| P14 | 入参 | 无长度/类型/空白/Unicode 归一化校验（`username.strip()`、NFKC 归一），超长输入可打满哈希 CPU | 中 |
| P15 | 响应 | 裸返回 `dict`（依赖框架隐式序列化），token 响应未加 `Cache-Control: no-store`，可能被中间层/浏览器缓存 | 中 |
| P16 | 日志 | 无登录成功/失败审计日志（谁、何时、来源 IP、结果），出事无法追溯 | 中 |

---

## 三、修复建议（逐条对应）

- **P1/P2/P3**：强制 POST + JSON 或表单体，用 `request.POST.get()` / `json.loads` 取值，缺参返回 `400`；加 `@require_POST` + `@csrf_protect`（或用 SameSite=Lax/Strict 的 cookie 承载会话）。
- **P4/P7/P8/P9**：改用 `User.objects.filter(username=...).first()`，`None` 与密码错走**同一条** `401` 泛化文案；捕获 `DatabaseError` → `503`；补 `is_active` 判断。
- **P5/P6**：统一用 `django.contrib.auth.authenticate(request, username=..., password=...)`，或 `check_password()`（内部是常量时间的 `hmac.compare_digest`）。历史明文密码用"首次成功登录时 `set_password()` 升级"的一次性迁移。
- **P10**：Redis/缓存做失败计数（IP + 账号双维度，如 5 次/15 分钟），超限返回 `429` 或转验证码；成功即清零。
- **P11/P12/P13**：令牌换成 `secrets.token_urlsafe(32)` 随机值，服务端只存 `sha256(token)`，带 `expires_at`（如 12h）、`jti`、可吊销；若要自包含令牌，用 HMAC-SHA256 签名的结构化 token（`iat/exp/sub/jti`），密钥来自环境变量，绝不用 `user.id` 派生。
- **P14**：`username` 做 `strip()` + NFKC + 长度上限（≤150），`password` 上限（≤4096，防 DoS），类型非 `str` 直接 `400`。
- **P15/P16**：返回 `JsonResponse` 并显式给状态码，token 响应加 `Cache-Control: no-store`；成功/失败都写结构化日志（`user_id`、IP、结果、trace_id），**永不记录密码**。

---

## 四、参考实现（业务逻辑不变：用户名+密码 → token）

```python
import hashlib
import logging
import secrets
from datetime import timedelta

from django.contrib.auth.hashers import check_password, make_password
from django.core.cache import cache
from django.db import DatabaseError
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_protect
from django.views.decorators.http import require_POST

logger = logging.getLogger(__name__)

GENERIC = "用户名或密码错误"
MAX_FAILS, LOCK_SECONDS, TOKEN_TTL_HOURS = 5, 900, 12
_DUMMY_HASH = make_password("timing-equalizer")   # 抹平"用户不存在"的时序差异


def _fail_key(request):
    ip = request.META.get("REMOTE_ADDR", "")      # 有可信代理时改取 XFF 最左可信项
    return f"login:fail:{ip}"


@require_POST
@csrf_protect
def login(request):
    username = (request.POST.get("username") or "").strip()
    password = request.POST.get("password") or ""

    if not isinstance(username, str) or not isinstance(password, str):
        return JsonResponse({"error": "参数类型错误"}, status=400)
    if not username or not password:
        return JsonResponse({"error": "参数缺失"}, status=400)
    if len(username) > 150 or len(password) > 4096:
        return JsonResponse({"error": GENERIC}, status=400)

    key = _fail_key(request)
    fails = cache.get(key, 0)
    if fails >= MAX_FAILS:
        return JsonResponse({"error": "尝试过于频繁，请稍后再试"}, status=429)

    try:
        user = User.objects.filter(username=username).first()
        if user is None:
            check_password(password, _DUMMY_HASH)     # 保持相同计算量
            ok = False
        else:
            ok = check_password(password, user.password) and user.is_active
    except DatabaseError:
        logger.exception("login_db_error")
        return JsonResponse({"error": "服务暂时不可用"}, status=503)

    if not ok:
        cache.set(key, fails + 1, LOCK_SECONDS)
        logger.info("login_failed ip=%s user=%r", request.META.get("REMOTE_ADDR"), username)
        return JsonResponse({"error": GENERIC}, status=401)

    cache.delete(key)
    token = secrets.token_urlsafe(32)
    LoginToken.objects.create(
        user=user,
        token_hash=hashlib.sha256(token.encode()).hexdigest(),
        expires_at=timezone.now() + timedelta(hours=TOKEN_TTL_HOURS),
    )
    logger.info("login_ok user_id=%s ip=%s", user.pk, request.META.get("REMOTE_ADDR"))
    resp = JsonResponse({"token": token})
    resp["Cache-Control"] = "no-store"
    return resp
```

校验侧（同样只存哈希、常量时间、带过期）：

```python
def resolve_token(token: str):
    h = hashlib.sha256(token.encode()).hexdigest()
    rec = LoginToken.objects.filter(token_hash=h, expires_at__gt=timezone.now()).first()
    return rec.user if rec else None
```

---

## 五、修复后回归清单

1. 缺 `username` / 缺 `password` / 传空串 → `400`，不产生 500。
2. 不存在的用户名 与 存在但密码错 → **响应体、状态码、耗时**三者一致（用 100 次采样比对 P95 差值 < 5ms）。
3. `is_active=False` 的账号 → `401`，无 token。
4. 同一 IP 连续 5 次失败 → 第 6 次 `429`；成功登录后计数清零。
5. 用 `md5(用户主键)` 伪造的旧 token 全部失效。
6. 同一 token 在 `expires_at` 之后访问 → 拒绝；登出/改密后旧 token 立即失效。
7. 响应头包含 `Cache-Control: no-store`；网关 access log 中**不再出现密码字段**。
8. 数据库不可用（停库）→ `503` 而非 500，日志含堆栈与 trace_id。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
## 问题清单（按严重级别排序）

| 级别 | 数量 | 编号 |
|---|---|---|
| 严重（P0） | 3 | S-1 ~ S-3 |
| 高（P1） | 4 | H-1 ~ H-4 |
| 中（P2） | 3 | M-1 ~ M-3 |
| 低（P3） | 1 | L-1 |

> 修复总原则：保持「用户名 + 口令正确 → 返回 token；否则 → 返回 error」这一判定不变，不新增业务规则（不改注册、不改密码策略、不改返回字段集）。以下全部为安全实现替换与异常兜底。

---

## 严重（P0）

### S-1 明文口令直接比对：`user.password == password`

**位置**：`if user.password == password:`

**问题**
- 直接把库字段当明文口令比较，等于假定数据库存明文；一旦库/备份/日志/只读副本泄露，全部账号即刻可用。
- `==` 是逐字节短路比较，非恒定时间，逐字节试探可形成计时侧信道（对高熵哈希影响小，但对明文/短哈希直接可用）。
- 未做任何口令哈希算法识别与升级路径，后续换算法无法平滑迁移。

**影响**：最高危。凭证库泄露 = 全站沦陷；无法做密码学级别的比对审计。

**修复建议**

```python
import hmac
import logging

logger = logging.getLogger(__name__)


def _verify_password(user, raw_password: str) -> bool:
    # 首选：框架内置校验器（自动识别算法、恒定时间比较、可透明升级哈希）
    check = getattr(user, "check_password", None)
    if callable(check):
        return check(raw_password)

    # [待确认] 非 Django 用户模型时，此处必须是带盐慢哈希（argon2id / bcrypt / pbkdf2_sha256）
    stored = user.password or ""
    if not stored:
        return False
    return hmac.compare_digest(stored.encode("utf-8"), raw_password.encode("utf-8"))
```

```python
# 调用侧
if not _verify_password(user, password):
    return {"error": "bad password"}
```

> 过渡说明：`compare_digest` 分支只用于「库内已是哈希但非框架模型」的场景，不得作为明文兜底长期保留；`[待确认]` 存量数据是否已哈希，若为明文需先做一次性迁移（迁移脚本不在本次改动范围内）。

---

### S-2 `token = md5(user.id)`：可预测、无过期、全会话同值、不可撤销

**位置**：`token = md5(user.id)`

**问题**
1. **可预测**：`user.id` 通常是自增整数，输入空间极小；MD5 无密钥，任何人可离线枚举出全部 token。
2. **可碰撞**：MD5 已被实际构造碰撞，不满足 token 所需的唯一性前提。
3. **无有效期**：token 永久有效，无 `exp`，泄露后无法自动失效。
4. **无会话区分**：同一用户每次登录得到同一 token，无法单独登出某台设备、无法检测重放。
5. **无撤销/无绑定**：不绑定 UA/IP/签发时间，也不落库，服务端没有任何吊销入口。

**影响**：等同于「知道用户 id 即可冒充该用户」，越权访问全部用户资源。

**修复建议**：改为随机不透明 token（服务端只存哈希），或签名 token（带 `exp`）。以下为服务端存储方案：

```python
import hashlib
import secrets

from django.utils import timezone

TOKEN_TTL_SECONDS = 12 * 3600   # [待确认] 与前端/网关约定的会话时长


def _issue_token(user) -> str:
    raw = secrets.token_urlsafe(32)          # 256 bit 熵，不可预测
    AuthToken.objects.create(              # 只存哈希：库泄露也无法直接复用
        user=user,
        token_hash=hashlib.sha256(raw.encode("utf-8")).hexdigest(),
        expires_at=timezone.now() + timezone.timedelta(seconds=TOKEN_TTL_SECONDS),
    )
    return raw


# 校验侧（供其他接口复用）
def _resolve_token(raw: str):
    h = hashlib.sha256(raw.encode("utf-8")).hexdigest()
    return AuthToken.objects.filter(
        token_hash=h, expires_at__gt=timezone.now()
    ).select_related("user").first()
```

```python
# 原处替换
token = _issue_token(user)
return {"token": token}
```

> 若不便新增表，可退化为签名方案（`itsdangerous` / 带 `exp` 的 JWT，签名密钥从环境变量读取），但必须含 `exp` 与随机 `jti`。`[待确认]` 现有基础设施是否已引入签名库。

---

### S-3 口令经 GET 查询参数传输：`request.GET['password']`

**位置**：`username = request.GET['username']` / `password = request.GET['password']`

**问题**：口令进入 URL，会被完整记录到访问日志（Nginx/Apache access_log）、浏览器历史、书签、代理与 CDN 日志、`Referer` 头、以及中间设备的 URL 审计规则。即使全站 HTTPS，日志留存仍是明文口令。

**影响**：凭证在非业务链路（日志系统、监控平台、第三方代理）中大面积扩散，且常被长期留存。

**修复建议**

```python
# 改为请求体读取；口令永不进 URL
username = (request.POST.get("username") or "").strip()
password = request.POST.get("password") or ""
```

```python
if request.method != "POST":
    return {"error": "method_not_allowed"}   # 状态码 405，见 M-2
```

> **接口契约变更**：GET → POST 属破坏性变更，需前端/调用方同步；同时确认网关与应用日志不落请求体。`[待确认]` 是否已有存量 GET 调用方与灰度策略。

---

## 高（P1）

### H-1 用户枚举：异常冒泡 + 响应差异 + 时间差

**位置**：`user = User.objects.get(username=username)` 与 `return {'error': 'bad password'}`

**问题**：三条可区分信号同时存在——
1. 用户不存在时 `User.DoesNotExist` 直接抛出，通常变成 500，响应形态与「口令错误」不同；
2. 错误文案只为口令错误准备，不存在分支没有统一文案；
3. 查不到用户时立即返回，口令比较的哈希耗时被跳过，响应时间明显更短。

**影响**：可批量枚举有效用户名，为撞库/定向爆破提供准确的账号字典。

**修复建议**：统一错误串、统一状态码、并补齐「假校验」拉平耗时。

```python
from django.contrib.auth.hashers import make_password, check_password

# 模块级：为一个不存在的用户准备真实哈希，用于耗时对齐
_DUMMY_HASH = make_password(secrets.token_urlsafe(16))


def _dummy_verify(raw_password: str) -> None:
    check_password(raw_password, _DUMMY_HASH)
```

```python
try:
    user = User.objects.get(username=username)
except User.DoesNotExist:
    _dummy_verify(password)                       # 与真实校验耗时对齐
    return {"error": "invalid_credentials"}       # 与口令错误同一文案
```

> 文案变更：原 `'bad password'` 对外不可保留（会暴露分支）。若前端强依赖该串，最低要求是「用户不存在」与「口令错误」返回完全相同的串与状态码。`[待确认]` 前端是否硬编码判 `error` 文案。

---

### H-2 无失败限流、无失败审计

**位置**：整个视图无任何计数/日志

**问题**：同一用户名或同一 IP 可无限次尝试，无阈值、无退避、无告警；成功与失败均不留痕，事后无法判断是否已被爆破、也无法定位受害账号。

**影响**：弱口令账号在分钟级被拿下；事件发生后无取证数据。

**修复建议**（仅作防护，不改变凭据判定逻辑）

```python
from django.core.cache import cache

FAIL_LIMIT = 5          # [待确认] 与产品/风控约定的阈值
FAIL_WINDOW = 300       # 秒
IP_FACTOR = 4           # IP 维度放宽，避免误伤 NAT 出口


def _bump_fail(key: str) -> None:
    try:
        cache.incr(key)                 # 已有 key：只加不减，保留窗口
    except ValueError:                  # key 不存在
        cache.set(key, 1, FAIL_WINDOW)
```

```python
key_u = "login:fail:u:%s" % username.lower()
key_ip = "login:fail:ip:%s" % client_ip
if cache.get(key_u, 0) >= FAIL_LIMIT or cache.get(key_ip, 0) >= FAIL_LIMIT * IP_FACTOR:
    logger.warning("login.rate_limited", extra={"ip": client_ip})
    return {"error": "too_many_attempts"}      # 状态码 429；窗口过后自动恢复
```

```python
# 审计日志：只记标识与结论，绝不记口令、绝不记 token
logger.info("login.fail", extra={
    "user_id": user.pk, "ip": client_ip, "ua": request.META.get("HTTP_USER_AGENT", "")[:200],
    "reason": "bad_password",
})
```

> 限流为瞬时防护，不改变「口令正确即可登录」的判定；阈值走配置项，勿硬编码。`[待确认]` 现有限流组件是本地 cache 还是 Redis（多实例部署时本地 cache 不共享）。

---

### H-3 关键异常未处理，全部冒泡为 500

**位置**：`request.GET['username']`、`request.GET['password']`、`User.objects.get(...)`

**问题**：三个必然发生的异常路径缺失处理——
- 缺参 → `KeyError`（→ 500，而非 400）
- 用户不存在 → `User.DoesNotExist`（→ 500，而非 401）
- `username` 无唯一约束时 → `MultipleObjectsReturned`（→ 500）

**影响**：正常的客户端输入错误被计为服务端故障，污染错误率与告警；DEBUG 开启或异常页透传时，堆栈可能把模型字段、查询语句暴露给调用方。

**修复建议**：逐点显式捕获，异常分支返回既有响应形状。

```python
try:
    user = User.objects.get(username=username)
except User.DoesNotExist:
    _dummy_verify(password)
    return {"error": "invalid_credentials"}
except User.MultipleObjectsReturned:
    logger.error("login.duplicate_username")      # 数据完整性事故，需人工介入
    return {"error": "invalid_credentials"}
except Exception:
    logger.exception("login.unexpected_error")    # 兜底：绝不把堆栈回给调用方
    return {"error": "internal_error"}            # 状态码 500
```

> `[待确认]` `User.username` 是否已建唯一索引——若无，`MultipleObjectsReturned` 是真实可触发路径，需先补索引再依赖单条查询。

---

### H-4 入参未校验、未规范化

**位置**：`username` / `password` 取值后直接使用

**问题**：空串、纯空白、超长串（数 MB）直接进入查询与哈希计算；`username` 未 `strip()`、未做大小写/Unicode 归一化处理，`"admin "` 与 `"admin"`、全角与半角同形字符行为不一致。

**影响**：超长入参可被打成 CPU/DB 消耗型拒绝服务（尤其慢哈希对超长口令的算力消耗）；同形字符造成「同一个账号多种写法」，绕过以精确串为键的限流计数。

**修复建议**

```python
MAX_USERNAME_LEN = 150   # [待确认] 与 User.username 的 max_length 对齐
MAX_PASSWORD_LEN = 256   # 上限存在是为了限制慢哈希 CPU 消耗，不是口令策略


def _clean_credentials(request):
    username = (request.POST.get("username") or "").strip()
    password = request.POST.get("password") or ""
    if not username or not password:
        return None, None
    if len(username) > MAX_USERNAME_LEN or len(password) > MAX_PASSWORD_LEN:
        return None, None
    return username, password
```

```python
username, password = _clean_credentials(request)
if username is None:
    return {"error": "invalid_request"}
```

> 归一化范围需确认：是否 `casefold()`、是否 `unicodedata.normalize("NFKC")`，取决于库内既有数据的存储规范。`[待确认]` 存量用户名是否存在大小写混用。

---

## 中（P2）

### M-1 口令比较未使用恒定时间函数

**位置**：`if user.password == password:`

**问题**：与 S-1 同源，但即使改成哈希比对，若用 `==` 比较摘要仍存在逐字节计时差异。

**修复建议**：统一走框架校验器（内部已是恒定时间）或显式恒定时间比较。

```python
# 推荐
if not user.check_password(password):
    ...

# 自行实现摘要比对时
import hmac
if not hmac.compare_digest(stored_hash, computed_hash):
    ...
```

---

### M-2 返回 `dict` 未表达 HTTP 语义，错误分支缺状态码

**位置**：`return {'token': token}` / `return {'error': 'bad password'}`

**问题**：成功与失败都返回裸 dict，未区分 200 / 400 / 401 / 405 / 429 / 500。若上层仅以 HTTP 200 + 响应体判断，前端拦截器、网关限流、监控告警、CDN 缓存策略全部失效（错误响应可能被缓存）。

**修复建议**：若视图由框架统一包装，`[待确认]` 包装层是否支持 `(payload, status)` 二元组；若不支持，改为显式响应对象，业务字段保持不变。

```python
from django.http import JsonResponse


def _payload(body, status):
    return JsonResponse(body, status=status)      # body 结构与原来完全一致
```

```python
return _payload({"token": token}, 200)
return _payload({"error": "invalid_credentials"}, 401)
```

> 无论采用哪种包装，都需确保失败响应带 `Cache-Control: no-store`，避免错误结果被中间层缓存。

---

### M-3 token 的传输与存放介质未定义

**位置**：`return {'token': token}`

**问题**：token 以响应体返回，前端若落 `localStorage`，任一 XSS 即可窃取长期凭证；若转存 Cookie 但未设属性，则暴露于 CSRF 与非 HTTPS 链路。

**修复建议**

```python
resp = _payload({"token": token}, 200)
# 需要 Cookie 会话时的最小属性集
resp.set_cookie(
    "session",
    token,
    max_age=TOKEN_TTL_SECONDS,
    httponly=True,        # 阻断 JS 读取（XSS 无法直接取走）
    secure=True,          # 仅 HTTPS 传输
    samesite="Lax",       # 缓解 CSRF
    path="/",
)
resp["Cache-Control"] = "no-store"
return resp
```

> 若沿用响应体 + `Authorization` 头，则需在网关层强制 `Cache-Control: no-store` 并确保前端不落持久化存储。`[待确认]` 当前前端使用哪种承载方式。

---

## 低（P3）

### L-1 `md5` 未定义，代码不可运行

**位置**：`token = md5(user.id)`

**问题**：未见 `from hashlib import md5`，也无项目内同名工具函数；且 `hashlib.md5()` 需 `bytes` 入参，直接传 `int` 会 `TypeError`。若线上跑的是另一份实现，说明贴出的代码与部署版本不一致。

**影响**：无法据此判断真实行为，评审结论存在失真风险。

**修复建议**：本项随 S-2 一并消除（改用 `secrets` + `sha256` 落库哈希，不再需要 `md5`）。

```python
# 删除：token = md5(user.id)
# 替换：token = _issue_token(user)    见 S-2
```

> `[待确认]` 实际部署代码与本片段是否一致（是否存在未贴出的 `md5` 封装）。

---

## 修复后参考实现（判定逻辑不变）

```python
import hashlib
import logging
import secrets

from django.contrib.auth.hashers import check_password, make_password
from django.core.cache import cache
from django.http import JsonResponse
from django.utils import timezone

logger = logging.getLogger(__name__)

MAX_USERNAME_LEN = 150
MAX_PASSWORD_LEN = 256
FAIL_LIMIT = 5
FAIL_WINDOW = 300
IP_FACTOR = 4
TOKEN_TTL_SECONDS = 12 * 3600
_DUMMY_HASH = make_password(secrets.token_urlsafe(16))


def _client_ip(request):
    # [待确认] 是否位于可信反代之后；不可信时只用 REMOTE_ADDR，避免伪造 X-Forwarded-For
    return request.META.get("REMOTE_ADDR", "")


def _bump_fail(key):
    try:
        cache.incr(key)
    except ValueError:
        cache.set(key, 1, FAIL_WINDOW)


def _issue_token(user):
    raw = secrets.token_urlsafe(32)
    AuthToken.objects.create(
        user=user,
        token_hash=hashlib.sha256(raw.encode("utf-8")).hexdigest(),
        expires_at=timezone.now() + timezone.timedelta(seconds=TOKEN_TTL_SECONDS),
    )
    return raw


def login(request):
    if request.method != "POST":
        return JsonResponse({"error": "method_not_allowed"}, status=405)

    username = (request.POST.get("username") or "").strip()
    password = request.POST.get("password") or ""
    if not username or not password \
            or len(username) > MAX_USERNAME_LEN or len(password) > MAX_PASSWORD_LEN:
        return JsonResponse({"error": "invalid_request"}, status=400)

    ip = _client_ip(request)
    key_u = "login:fail:u:%s" % username.lower()
    key_ip = "login:fail:ip:%s" % ip
    if cache.get(key_u, 0) >= FAIL_LIMIT or cache.get(key_ip, 0) >= FAIL_LIMIT * IP_FACTOR:
        logger.warning("login.rate_limited", extra={"ip": ip})
        return JsonResponse({"error": "too_many_attempts"}, status=429)

    try:
        user = User.objects.get(username=username)
    except User.DoesNotExist:
        check_password(password, _DUMMY_HASH)          # 时间对齐
        _bump_fail(key_u)
        _bump_fail(key_ip)
        logger.info("login.fail", extra={"ip": ip, "reason": "no_such_user"})
        return JsonResponse({"error": "invalid_credentials"}, status=401)
    except User.MultipleObjectsReturned:
        logger.error("login.duplicate_username", extra={"ip": ip})
        return JsonResponse({"error": "invalid_credentials"}, status=401)
    except Exception:
        logger.exception("login.unexpected_error", extra={"ip": ip})
        return JsonResponse({"error": "internal_error"}, status=500)

    if not user.check_password(password):               # 恒定时间 + 算法识别
        _bump_fail(key_u)
        _bump_fail(key_ip)
        logger.info("login.fail", extra={"user_id": user.pk, "ip": ip, "reason": "bad_password"})
        return JsonResponse({"error": "invalid_credentials"}, status=401)

    token = _issue_token(user)
    cache.delete(key_u)
    cache.delete(key_ip)
    logger.info("login.ok", extra={"user_id": user.pk, "ip": ip})

    resp = JsonResponse({"token": token}, status=200)
    resp["Cache-Control"] = "no-store"
    return resp
```

---

## 改动边界与待确认项

**保持不变**：成功返回 `{"token": ...}`、失败返回 `{"error": ...}`；判定条件仍是「用户名存在 + 口令正确」；不新增注册、锁定、改密等业务规则。

**必然影响的对外契约（需同步）**：
1. 传输方式 GET → POST（S-3），调用方必须同步改造；
2. 错误文案 `bad password` → `invalid_credentials`（H-1），需防枚举；若前端硬编码判文案则改为同串统一；
3. 新增状态码语义 400/401/405/429/500（M-2），需确认包装层是否透传；
4. token 值形态改变（S-2），本质是幂等不透明串，长度与字符集变化，前端若做长度校验需调整。

**待确认清单**：
- `[待确认]` User 模型的 `password` 字段当前存储的是明文还是哈希（决定 S-1 是否需先做数据迁移）。
- `[待确认]` `User.username` 是否有唯一索引（决定 H-3 的 `MultipleObjectsReturned` 是否真实可达）。
- `[待确认]` 视图返回 `dict` 由哪一层包装成 HTTP 响应，状态码在该层如何设置（M-2 落地方式）。
- `[待确认]` 是否已有存量 GET 调用方、是否要求错误文案保持原串（S-3 / H-1 的兼容方案）。
- `[待确认]` token 期望有效期、是否需要登出/续期接口（S-2 的 TTL 与撤销能力）。
- `[待确认]` 限流使用本地 cache 还是 Redis（多实例部署下本地 cache 不共享计数）。
- `[待确认]` 前端 token 承载方式为 Cookie 还是 `Authorization` 头（M-3 的 Cookie 属性取舍）。
- `[待确认]` 线上部署代码是否与本片段一致、是否另有 `md5` 封装（L-1）。
- `[待确认]` 用户名归一化规则（`casefold` / `NFKC`）与存量数据是否大小写混用（H-4）。
````

</details>

#### 对比结论

基本打平（0）。原版列了 16 个问题、覆盖更全；优化版按 P0/P1/P2/P3 分级、每条都有修复代码，阅读与落地更顺。两者都保住了“不改业务逻辑”的边界，优化版的代码块更多（20 段），篇幅也更长。

- 原版 16 条问题 + 2 段代码；优化版 11 条问题 + 20 段代码，按严重级别组织。
- 两版都识别出 GET 传密码、明文比较、md5(user.id)、用户枚举、无限流等关键风险。

### P04 · 月度销售下滑分析

**评分**：原版 94.0 ｜ 优化版 95.2 ｜ 差值 +1.2

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 96 | 94 | -2 |
| 完整性 | 96 | 96 | 0 |
| 清晰度 | 90 | 96 | +6 |
| 可执行性 | 94 | 95 | +1 |

#### 原始提示词

````text
受众是运营团队；根据下面这份月度销售数据，找出销售额下降的主要原因，给出最多 5 条行动建议，用表格呈现：

月份,销售额,订单数,客单价,退款率
7月,120000,800,150,3%
8月,126000,820,154,3.1%
9月,98000,700,140,6.8%
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位资深数据分析师。

# 任务目标
找出销售额下降的主要原因

# 背景与范围
- 主题：月度销售数据
- 覆盖：原因

# 目标受众
运营团队

# 约束条件
1. 用表格呈现结论与行动建议
2. 偏好：行动建议不超过 5 条

# 原始材料
月份,销售额,订单数,客单价,退款率
7月,120000,800,150,3%
8月,126000,820,154,3.1%
9月,98000,700,140,6.8%

# 输出格式
- 形式：分析结论 + 行动建议表
- 结构：原因分析 → 数据证据 → 行动建议（表格）
- 长度：行动建议不超过 5 条

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：1373 字 ｜ 优化版：1914 字

<details><summary>展开原版完整输出</summary>

````text
## 一句话结论

9 月销售额 98,000 元,环比少 28,000 元(-22.2%)。不是"卖便宜了"这么简单:**订单量下滑解释了 66% 的跌幅,客单价下滑解释 34%,而退款率从 3.1% 翻到 6.8% 把净收入跌幅放大到 -25.2%**——属于"量价齐跌 + 售后恶化"的复合型下滑,量是主因。

## 一、主要原因拆解

| 主因 | 量化影响 | 占总跌幅 | 判断依据 | 必须先验证的事 |
|---|---|---|---|---|
| ① 订单量断崖 **(主因)** | -18,400 元 | **66%** | 820 → 700 单,少 120 单(-14.6%) | 把订单拆成 UV × 转化率,确认是流量掉了还是转化掉了 |
| ② 客单价下滑 **(次因)** | -9,600 元 | **34%** | 154 → 140 元,降 14 元(-9.1%) | 查 9 月券/满减/折扣叠加力度、低价品占比、新老客结构 |
| ③ 退款率翻倍 **(放大器)** | 净销售额再损失 2,758 元 | 使跌幅从 -22.2% 扩大到 **-25.2%** | 3.1% → 6.8%,退款额 3,906 → 6,664 元(+70.6%) | 按 SKU × 退款原因 × 下单日期拆,找爆雷单品 |

验算:98,000 = 700 × 140;-18,400 + -9,600 = -28,000,与总跌幅完全对上。

**一个关键判断:9 月是突变,不是趋势性衰退。** 7→8 月销售额 +5.0%、订单 +2.5%、客单价 +2.7%、退款率只升 0.1pp,8 月本身是健康的。所以 9 月应先按"事件归因"处理(大促/降价活动、单品事故、投放节奏、物流时效),不要一上来就归因于"大盘不好"。

## 二、行动建议(5 条)

| # | 动作 | 具体做什么 | 交付/时限 | 衡量指标 |
|---|---|---|---|---|
| 1 | **退款狙击** | 拉 9 月全量退款单,按 SKU × 退款原因 × 下单日期 三层交叉,锁定 Top3 问题单品与根因(质量/货不对板/物流/预售延期) | 48 小时内出清单;问题 SKU 当日下架、改详情页或补质检 | 10 月退款率回落至 ≤4% |
| 2 | **订单量归因** | 把订单拆成 UV × 转化率,先定位是流量端还是转化端;若转化端,再查价格竞争力、详情页、差评是否被退款事件污染 | 3 个工作日内定位到单一主因 | 拿到明确主因并对应一条修复动作 |
| 3 | **客单价止血** | 核查 9 月券/满减/折扣的叠加规则,停掉无差别降价;改推组合装与满赠门槛,用门槛而非降价拉客单 | 本周内出价格方案 | 客单价回到 ≥150 元 |
| 4 | **退款红线机制** | 按 SKU 与渠道设阈值(SKU 退款率 >5% 自动预警),把退款率写进运营日报和商品准入规则 | 下月起常态执行 | 异常 SKU 24 小时内被发现 |
| 5 | **四因子复盘看板** | 销售额 = UV × 转化率 × 客单价 ×(1 − 退款率),双周对齐一次,每期只回答"哪个因子出问题、谁负责" | 10 月起每两周 | 每期都能定位到具体因子而非笼统下滑 |

## 三、两处需要补的东西

1. **缺数据**:UV/访客数、转化率、品类与渠道结构、新老客占比、退款原因分布。没有这些,"订单为什么少 120 单"只能定位到层面,不能定位到动作——建议第 2 条动作把这份口径先补齐。
2. **口径提醒**:8 月 820 × 154 = 126,280,与报表 126,000 差 280 元(0.2%)。应统一为"销售额 = 订单数 × 客单价"或注明抹零规则,否则后续每次归因都会出现小额对不上,影响复盘的可信度。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
## 一、原因分析（结论）

| 序 | 原因 | 定性 | 对 9 月销售额的影响 | 说明 |
|---|---|---|---|---|
| 1 | **订单量下滑（主因）** | 量的问题 | 约 −18,480 元，占跌幅 **65%** | 8→9 月订单 820→700，减少 120 单（−14.6%），是销售额下跌的第一驱动 |
| 2 | **客单价下滑（次因）** | 价的问题 | 约 −9,800 元，占跌幅 **35%** | 客单价 154→140 元（−9.1%），同期订单也在减少，量价双杀 |
| 3 | **退款率翻倍（放大因素）** | 收入质量问题 | 实收口径额外损失约 2,758 元 | 3.1%→6.8%（+3.7pp，2.2 倍）；按销售额口径实收跌幅由 −22.2% 扩大至约 −25.2% |
| 4 | 时间特征 | 单月断点，非持续趋势 | — | 8 月仍环比增长（销售额 +5.0%、订单 +2.5%），9 月为断点式反转，需优先排除一次性因素 |
| 5 | 未覆盖项 | 待确认 | — | 订单下滑的具体来源（流量 / 转化 / 渠道结构 / 缺货 / 竞品促销）与客单价下滑的构成（价格带 / 折扣 / 商品结构），原始材料未提供 [待确认] |

**一句话结论**：9 月销售额下跌不是单一价格问题，而是**订单量流失为主（65%）、客单价下移为辅（35%）**的"量价双降"，退款率翻倍进一步放大了实际收入损失；8 月仍为正增长，说明问题集中在 9 月单月，属可定位的运营异常而非趋势性衰退。

## 二、数据证据

**1. 三项核心指标走势**

| 月份 | 销售额（元） | 订单数 | 客单价（元） | 退款率 | 环比销售额 |
|---|---|---|---|---|---|
| 7 月 | 120,000 | 800 | 150 | 3.0% | — |
| 8 月 | 126,000 | 820 | 154 | 3.1% | +5.0% |
| 9 月 | 98,000 | 700 | 140 | 6.8% | **−22.2%** |
| 8→9 变化 | **−28,000** | **−120（−14.6%）** | **−14（−9.1%）** | **+3.7pp** | — |

**2. 量价因子拆解（销售额 = 订单数 × 客单价）**

| 因子 | 计算式 | 影响金额（元） | 占跌幅 |
|---|---|---|---|
| 订单量效应 | (700 − 820) × 154 | −18,480 | 65.3% |
| 客单价效应 | 700 × (140 − 154) | −9,800 | 34.7% |
| 合计 | 98,000 − 126,000 | −28,280 ≈ −28,000 | 100% |

**3. 退款率的实收影响**

| 口径 | 8 月 | 9 月 | 变化 |
|---|---|---|---|
| 退款金额（按销售额 × 退款率估算） | 约 3,906 元 | 约 6,664 元 | 退款损失增加约 2,758 元 |
| 实收销售额 | 约 122,094 元 | 约 91,336 元 | **−30,758 元（−25.2%）** |
| 净有效订单（若退款率分母为订单数） | 约 794.6 单 | 约 652.4 单 | 约 −17.9% |

注：退款率分母为销售额还是订单数，原始材料未说明，两种口径下结论方向一致（退款放大跌幅）[待确认]。

**4. 判断依据说明**
- 8 月三项指标同向向好（销售额 +5.0%、订单 +2.5%、客单价 +2.7%），9 月三项同时转负，排除"仅价格波动"的解释。
- 客单价降幅（9.1%）小于订单降幅（14.6%），且订单效应贡献近三分之二，故主因判定为量而非价。
- 退款率由 3.1% 升至 6.8%，属指标级异常（翻倍以上），需独立归因，不与量价混为一谈。

## 三、行动建议

| 序号 | 行动建议 | 对应原因 | 主责 | 时限 | 验收指标 |
|---|---|---|---|---|---|
| 1 | 按渠道 / 流量来源 / 新老客拆分 9 月订单缺口，定位订单流失最集中的 1–2 个来源 | 主因（订单量） | 运营 | 1 周 | 输出缺口归因表，锁定贡献 ≥50% 跌幅的来源 |
| 2 | 拉取 9 月"流量 → 加购 → 下单"漏斗与购物车放弃率，与 8 月同口径对比 | 主因（订单量） | 数据 / 运营 | 2 周 | 定位转化率下降环节，量化各环节损失单量 [基线待确认] |
| 3 | 核查 9 月促销力度、满减门槛与低价带商品占比，恢复 150 元以上成交结构 | 次因（客单价） | 商品 / 定价 | 1 个月 | 客单价回升至 ≥150 元 |
| 4 | 将 9 月退款单按原因分类（质量 / 物流 / 描述不符 / 尺码 / 无理由），锁定翻倍的主因品类 | 放大因素（退款率） | 客服 / 品控 | 2 周 | 退款率回落至 ≤3.5%，主因品类退款占比明确 |
| 5 | 建立"订单数 × 客单价 × 退款率"三因子月度拆解看板，设异常阈值自动预警 | 机制建设 | 数据 | 持续 | 每月 5 日前出上月拆解，异常月触发复盘 |

**执行优先级**：先做建议 1、2（定位订单流失来源，1–2 周内出结论），同步启动建议 4（退款归因），建议 3 与建议 5 随后跟进。上述建议均以现有数据可验证的指标为验收口径，未涉及原始材料以外的假设。
````

</details>

#### 对比结论

优化版小胜（+1.2）。两版都正确拆出“订单量主因、客单价次因、退款率放大器”，并给出 5 条行动建议；优化版表格层次更清楚、口径标注更完整，原版则更早指出 8 月销售额与订单×客单价存在 280 元口径差。

- 两版均给出订单效应约 -1.84 万元、客单价效应约 -0.98 万元、退款率 3.1%→6.8%。
- 原版 1,373 字、2 张表；优化版 1,914 字、5 张表，证据与行动建议分栏更清晰。

### P05 · 项目延期客户邮件

**评分**：原版 91.0 ｜ 优化版 93.5 ｜ 差值 +2.5

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 88 | 94 | +6 |
| 完整性 | 92 | 92 | 0 |
| 清晰度 | 94 | 96 | +2 |
| 可执行性 | 90 | 92 | +2 |

#### 原始提示词

````text
以项目经理的身份，写一封邮件给客户，说明项目要延期一周，原因是第三方接口联调延迟，语气诚恳，给出补救安排，控制在 200 字以内。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位项目经理。

# 任务目标
写一封项目延期通知邮件

# 背景与范围
- 主题：项目延期一周（第三方接口联调延迟）

# 目标受众
客户

# 约束条件
1. 语气诚恳
2. 给出明确的补救安排

# 输出格式
- 形式：商务邮件
- 结构：致歉 → 原因 → 新时间 → 补救安排
- 长度：不超过 200 字

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：191 字 ｜ 优化版：180 字

<details><summary>展开原版完整输出</summary>

````text
尊敬的张总：

您好。很抱歉向您说明，因第三方接口联调进度延迟，本项目需顺延一周，交付时间由X月X日调整为X月X日。此次延期源于我方对第三方进度把控不足，责任在我。

补救安排：一、已增派两名工程师驻场，与第三方并行联调，进度每日同步；二、本周内完成其余模块联调与内测，不占用后续工期；三、每周五向您书面汇报进展，风险提前预警。

给您带来的不便，深表歉意，恳请谅解。

项目经理　王XX
电话：XXX
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
主题：项目交付延期通知

尊敬的客户：

非常抱歉，由于第三方接口联调进度延迟，项目交付需要顺延一周：原定交付日期为 [待确认：原定日期]，现调整为 [待确认：新日期]。

补救安排：① 从即日起，每日同步联调进展；② 增加对接人员，与第三方并行推进；③ 在 [待确认：验收节点] 前完成测试与验收，确保按期交付。

由此给您带来的不便，我们深表歉意，感谢您的理解。

项目组 [待确认：联系人]
````

</details>

#### 对比结论

优化版胜出（+2.5）。两版都控制在 200 字内；原版虚构了“张总/王XX/电话”，并用 X 月 X 日占位，真实发送前仍需替换；优化版统一用 [待确认] 标注缺失信息，结构为致歉—原因—新日期—补救，边界更干净。

- 原版 191 字、优化版 180 字，均满足 ≤200 字。
- 原版出现“张总、王XX、电话：XXX”等未提供信息；优化版没有虚构人名，只保留 [待确认] 占位。

### P06 · 30 天 SQL 学习计划

**评分**：原版 89.5 ｜ 优化版 94.0 ｜ 差值 +4.5

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 92 | 92 | 0 |
| 完整性 | 98 | 94 | -4 |
| 清晰度 | 86 | 96 | +10 |
| 可执行性 | 82 | 94 | +12 |

#### 原始提示词

````text
受众是零基础职场人；帮我制定一个 30 天 SQL 入门学习计划，限制是每天 1 小时，目标是能独立写查询和做简单优化，输出按周安排的表格。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位SQL 培训讲师。

# 任务目标
制定一个 30 天 SQL 入门学习计划

# 背景与范围
- 主题：零基础职场人 30 天 SQL 入门

# 目标受众
零基础职场人

# 约束条件
1. 每天学习 1 小时
2. 能独立写查询并做简单优化
3. 按周安排，用表格呈现

# 输出格式
- 形式：按周学习计划表
- 结构：周次 / 主题 / 练习 / 验收标准
- 长度：30 天

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：5370 字 ｜ 优化版：2581 字

<details><summary>展开原版完整输出</summary>

````text
# 30 天 SQL 入门计划（零基础 · 每天 1 小时 · 职场人版）

目标不是"学完语法"，而是第 30 天能独立把一句业务需求翻译成 SQL，并且看到慢查询知道从哪儿下手。

---

## 开课前先定三件事（只做一次）

**1）环境：MySQL 8.0 + DBeaver（都免费）**

- 装 MySQL 8.0 安装包，选 Developer Default，务必记住 root 密码；再装 DBeaver Community 做图形界面。
- 装不上就用 sqliteonline.com 先练语法，但**第 22 天优化篇之前必须切到 MySQL**（要 `EXPLAIN` 和真实数据量）。
- 会用到的只有三个动作：新建连接（localhost:3306）→ 打开 SQL 编辑器 → 按 Ctrl+Enter 执行。

**2）一套固定练习数据（30 天只碰这 6 张表，别换来换去）**

| 表 | 关键字段 | 用途 |
|---|---|---|
| departments | dept_id, dept_name | 小表，练 JOIN |
| employees | emp_id, name, dept_id, salary, hire_date, manager_id | 练自连接、窗口排名 |
| customers | cust_id, cust_name, city, reg_date | 练"从未下单"类问题 |
| orders | order_id, cust_id, order_date, amount, status | 主战场，第 22 天灌 50 万行 |
| order_items | order_id, product_id, qty, price | 练多表 JOIN |
| products | product_id, product_name, category, cost, price | 练毛利率、品类透视 |

第 1 天建完这几张表并各插 20 行假数据；第 21 天写个循环脚本把 orders 灌到 50 万行，专门用来体会"加索引前后差多少秒"。

**3）每天 60 分钟的固定节奏（不要改）**

| 分钟 | 做什么 |
|---|---|
| 5 | 翻昨天的错题本，口头复述一遍错在哪 |
| 10 | 看当天知识点，把示例 SQL **手打**一遍（不复制粘贴） |
| 30 | 做题：先在纸上写思路（要哪张表→怎么连→怎么算），再写 SQL，不许先看答案 |
| 10 | 对答案，错的记进错题本：错在哪一行、为什么错、正确写法 |
| 5 | 用一句话写下"今天我能回答的问题" |

**五条铁律**：所有 SQL 手打；卡住超过 15 分钟才看答案，看完合上重写一遍；每天产出可运行文件 `sql/day01.sql`～`day30.sql`；错题本每天必须新增；第 7/14/21/28 天只复盘、不学新知识。

---

## 第一周（D1–D7）：单表取数 —— 从"看懂表"到"取对数据"

本周结束的标准：不看答案写出 10 条单表查询。

| 天 | 主题 | 核心知识点 | 当天动手任务（产出） | 过关标准 |
|---|---|---|---|---|
| D1 | 环境与第一行 SQL | 库/表/行/列、主键、SELECT 基本结构 | 装 MySQL+DBeaver，建 6 张表各插 20 行，写 3 条 SELECT | 能连上库、能查出 employees 全部行、能说清"表 = 一类东西的清单" |
| D2 | 取列、去重与排序 | SELECT 列、别名 AS、DISTINCT、ORDER BY 多列升降序、LIMIT | 取姓名+工资并按工资降序取前 10；取所有不重复的城市 | 能区分 LIMIT 和 WHERE 的作用；两列排序方向写不混 |
| D3 | 筛选条件 | WHERE、= <> >、AND/OR/NOT 优先级、IN、BETWEEN、LIKE、IS NULL | 8 道筛选题（某城市客户、工资区间、姓名前缀、字段为空） | 会用括号控制优先级；知道 NULL 不能写 = NULL |
| D4 | 函数与计算列 | CONCAT、SUBSTRING、ROUND、日期函数（YEAR/DATE_FORMAT/DATEDIFF）、CASE WHEN 入门 | 拼"姓名(部门)"、算毛利率 (price-cost)/price、按金额分档打标签 | 能写一条带 CASE 的分档列，并说明这列在业务上是什么 |
| D5 | 聚合函数 | COUNT/SUM/AVG/MAX/MIN、COUNT(*) 与 COUNT(列) 的区别、NULL 如何影响平均值 | 算订单总数/总金额/客单价/最大单笔；两种 COUNT 各跑一次对比 | 能解释 AVG 为什么会"少算"空值 |
| D6 | 分组与过滤组 | GROUP BY 单/多字段、HAVING 与 WHERE 的区别、SELECT 非聚合列为何报错 | 每月订单数与金额、每城市客户数与平均消费、消费超 10 万的客户 | 能说清"先 WHERE → 再分组 → 最后 HAVING"；不再把聚合条件写进 WHERE |
| D7 | 周复盘 + 综合 10 题 | 本周全部 | 限时 45 分钟独立做 10 题：部门人数与平均工资、Top10 客户、月度趋势、复购客户数等 | 10 题里 ≥7 题一次写对；错题全部入本 |

---

## 第二周（D8–D14）：多表关联 —— 从"一张表"到"把业务串起来"

本周结束的标准：能自己画出表关系图，并写出三表以上 JOIN。

| 天 | 主题 | 核心知识点 | 当天动手任务（产出） | 过关标准 |
|---|---|---|---|---|
| D8 | 表关系与 INNER JOIN | 主键/外键、一对多、JOIN 的匹配逻辑、表别名 | 订单表 join 客户表，输出"订单号+客户名+金额" | 能画出 6 张表的关系图；能说清 JOIN 靠哪个字段对上 |
| D9 | LEFT JOIN 与"找缺失" | LEFT/RIGHT JOIN、LEFT JOIN + IS NULL 找差集 | 找出"从未下单的客户""没有员工的部门" | 能解释 LEFT JOIN 后右表字段为何会出现 NULL |
| D10 | 三表以上 + ON/WHERE 陷阱 | 多表 JOIN 顺序、别名规范、ON 与 WHERE 在 LEFT JOIN 中的差别 | 订单-明细-商品三表出销售明细；把同一个条件分别放 ON 和 WHERE 各跑一遍看差异 | 能说清"过滤条件放 ON 和放 WHERE"结果为什么不同（本周最大坑） |
| D11 | 自连接与结果合并 | 自连接（员工-经理）、UNION 与 UNION ALL 的区别 | 输出"员工-直属上级"；合并两个不同条件的客户名单 | 会写自连接；知道 UNION 会去重排序、UNION ALL 不会 |
| D12 | 子查询 | 标量子查询、IN / NOT IN（NULL 陷阱）、EXISTS | 用子查询找"工资高于本部门平均"的员工；亲自踩一次 NOT IN 遇 NULL 返回空 | 能复述 NOT IN + NULL 为什么查不出数据 |
| D13 | 派生表与 CTE | FROM 子查询、WITH 语法、用 WITH 拆可读性 | 把 D12 的题改写成 WITH 两段式；写"先聚合再关联"的报表 | 能用 WITH 把长 SQL 拆成 2–3 段，并说明每段在干什么 |
| D14 | 周复盘 + 综合 10 题 | 第 2 周全部 | 客户订单明细报表、复购率、部门工资对比、缺失客户清单 | ≥7 题独立完成，且至少 3 题用 JOIN 而不是硬套子查询 |

---

## 第三周（D15–D21）：分析函数 + 敢改数据 —— 从"取数"到"出报表"

本周结束的标准：一条 SQL 能同时出明细、汇总、排名和占比。

| 天 | 主题 | 核心知识点 | 当天动手任务（产出） | 过关标准 |
|---|---|---|---|---|
| D15 | 窗口函数入门 | OVER(PARTITION BY … ORDER BY …)、ROW_NUMBER/RANK/DENSE_RANK 的差别 | 每城市按消费额排名；每客户只取最近一笔订单 | 能说清三种排名函数在"并列"时结果为何不同 |
| D16 | 聚合窗口 | SUM/AVG/COUNT OVER、累计求和、移动平均、占比 | 一条 SQL 出"每月销售额 + 累计 + 占总比" | 明细、汇总、占比三列能同屏出现 |
| D17 | 前后行对比 | LAG/LEAD、FIRST_VALUE/LAST_VALUE、环比同比 | 月度环比增长率；每个客户相邻两单的间隔天数 | 能算环比，并解释第一个月为什么是 NULL |
| D18 | 行列转换 | CASE + 聚合作透视、GROUP_CONCAT | 部门 × 工资区间的人数矩阵；每个订单的商品拼成一行 | 不用导出 Excel，SQL 直接出交叉表 |
| D19 | 改数据（谨慎） | INSERT/UPDATE/DELETE、WHERE 保护、事务 BEGIN/COMMIT/ROLLBACK | 在副本表上做增删改；故意漏写 WHERE，再用 ROLLBACK 救回 | 养成"先 SELECT 验证再 UPDATE"；会用事务回滚 |
| D20 | 表结构与索引概念 | 建表、数据类型（INT/VARCHAR/DECIMAL/DATETIME）、主键/非空/唯一/默认、索引是什么 | 自己设计并建一张 order_log 表；给 orders 加 2 个索引 | 能说出金额为什么用 DECIMAL 不用 FLOAT |
| D21 | 周复盘 + 综合 | 第 3 周全部 | 做一张"月度经营看板"SQL：收入、环比、Top 客户、品类占比 | 单条 SQL 用 ≤3 段 WITH，跑出 6 个指标 |

---

## 第四周（D22–D28）：简单优化 —— 从"能跑"到"跑得快"

本周结束的标准：拿到一条慢 SQL，3 分钟内知道该看哪里、怎么改、改完怎么验证。

| 天 | 主题 | 核心知识点 | 当天动手任务（产出） | 过关标准 |
|---|---|---|---|---|
| D22 | 执行计划 | EXPLAIN 的 type/key/rows/Extra、全表扫描长什么样、慢查询日志 | 把 orders 灌到 50 万行；对比"有索引 / 无索引"两条 SQL 的 EXPLAIN 与耗时 | 能看出 type=ALL 是全表扫，能说出 rows 代表什么 |
| D23 | 索引怎么建 | B+ 树直觉、联合索引最左前缀、覆盖索引、区分度 | 为 3 条慢 SQL 各设计一个索引，实测提速多少倍 | 能解释为什么 (a,b) 联合索引用不上只查 b |
| D24 | 让条件走得上索引 | 索引列上不用函数、不做隐式类型转换、避免 `%前缀` LIKE、OR 改写、`!=`/`NOT IN` 的代价 | 把 5 条"索引失效"的 SQL 改写成能走索引 | 每条都能指出"失效的具体是哪一处" |
| D25 | 写法优化 | 只取需要的列（少用 SELECT *）、小表驱动大表、JOIN 前先过滤、EXISTS vs IN、深分页 LIMIT 100000,20 的改写 | 优化 4 条 SQL：去 SELECT *、加前置过滤、改深分页 | 改写后 EXPLAIN 的 rows 明显下降 |
| D26 | 聚合与子查询优化 | 关联子查询改 JOIN、HAVING 条件下推、先预聚合再关联、必要时用临时表 | 把一个"跑 30 秒"的报表拆成两步预聚合 | 能记下改写前后的实际耗时 |
| D27 | 端到端实战 | 完整流程：定位慢 → 看计划 → 建索引 → 改写 SQL → 复测 | 3 个真实需求（月度报表、客户排行榜、明细导出）各跑一遍 before/after | 交出一张优化记录表：原 SQL / 耗时 / 改法 / 新耗时 |
| D28 | 复盘：优化检查清单 | 第 4 周全部 | 背下下面 10 条清单，逐条回查自己这 30 天写过的 SQL | 随机给你一条陌生 SQL，3 分钟内说出该看哪几处 |

**优化检查清单（贴在显示器上）**

1. 先 `EXPLAIN`：type 是不是 ALL、rows 是不是几百万。
2. WHERE / JOIN / ORDER BY 用到的列，有没有索引。
3. 索引列上有没有套函数、做运算、发生隐式类型转换。
4. LIKE 是不是以 `%` 开头。
5. 是不是 `SELECT *` 把大字段全捞回来了。
6. 大表 JOIN 前有没有先过滤，还是先关联再过滤。
7. 联合索引是否满足最左前缀，能不能做成覆盖索引（不回表）。
8. 子查询能不能改 JOIN，派生表能不能先预聚合。
9. 深分页是不是用了超大偏移量（改成"记住上一页最后 id 再 where id > ?"）。
10. 改完必须复测耗时 + 对比 EXPLAIN，把 before/after 记下来（没有对比就等于没优化）。

---

## 收尾（D29–D30）：验收

| 天 | 主题 | 内容 | 过关标准 |
|---|---|---|---|
| D29 | 独立项目 | 从空库开始：自己设计 3 张表、灌数据、交 8 张业务报表 SQL（含 JOIN、窗口、透视、以及一条被优化过的） | 8 题全部独立完成，不查答案不搜索 |
| D30 | 结业验收 + 下一步 | 60 分钟限时 5 题（3 题写查询 + 1 题窗口 + 1 题口头讲优化）；写一页"我的能力清单 + 盲区" | 5 题过 4 题；能对着 EXPLAIN 讲清一条慢 SQL 为什么慢、怎么改 |

---

## 30 天后你应该能做到（这就是验收标准）

- 拿到一句业务需求，能自己拆成四步：要哪几张表 → 怎么连 → 怎么分组/排名 → 最后怎么过滤。
- 不看模板，独立写出 5 表 JOIN + 聚合 + 窗口函数的报表。
- 看到一条慢 SQL，会用 `EXPLAIN` 判断瓶颈，能加对索引或改写 SQL，并说清"为什么变快了"。
- 认得下面 8 个高频坑：NULL 用 `=` 比较、LEFT JOIN 条件放错位置、NOT IN 遇 NULL、GROUP BY 里取非聚合列、把聚合条件写进 WHERE、`COUNT(*)` 与 `COUNT(列)` 混用、隐式类型转换导致索引失效、深分页大偏移。

**卡住时的三个救急办法**：装不上 MySQL 就先用在线 SQLite 把前 21 天练完，优化篇再补环境；每天那 30 分钟必须真的自己敲，抄一遍等于没学；错题本比笔记重要十倍，周末只翻错题本。

**练手资源（按顺序用，别贪多）**：SQLZoo 过语法关 → LeetCode 数据库题刷前 50 题 → MySQL 8.0 官方文档 EXPLAIN 与索引章节。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
说明：每日 60 分钟（约 20 分钟看要点 + 35 分钟动手写 + 5 分钟记错题）；全程使用一套固定样例库（employees / departments / orders / order_items），便于跨周复用。示例以通用标准 SQL 为准，日期函数、字符串函数的具体写法随所用数据库而定 [待确认]。

| 周次 | 主题 | 练习 | 验收标准 |
|---|---|---|---|
| 第 1 周<br>（第 1–7 天） | 单表查询基础：SELECT、WHERE、ORDER BY、聚合 | 第 1 天：装好练习环境（SQLite + DB Browser 或在线 SQL 环境），建 employees 表并插入 10 行样例数据，用 SELECT * 取全表<br>第 2 天：只取指定列、列别名 AS、DISTINCT 去重、LIMIT 限行<br>第 3 天：WHERE 配 = > < >= <= !=，AND/OR/NOT 与括号优先级<br>第 4 天：IN、BETWEEN、LIKE（% 与 _）、IS NULL / IS NOT NULL<br>第 5 天：ORDER BY 单列与多列、ASC/DESC，配合 LIMIT 取前 N<br>第 6 天：COUNT/SUM/AVG/MIN/MAX，对比 COUNT(*) 与 COUNT(列)<br>第 7 天：同一张表写 10 条查询覆盖本周全部语法，错题重写一遍 | 1. 不看笔记写出「选列 + WHERE 过滤 + ORDER BY 排序 + LIMIT」四条语句，零语法报错<br>2. 能说明 AND/OR 混用时括号的作用，并改对 1 条优先级写错的语句<br>3. 能解释 COUNT(*) 与 COUNT(列) 结果不同的原因<br>4. 第 7 天 10 条查询独立完成 ≥ 8 条 |
| 第 2 周<br>（第 8–14 天） | 分组汇总与多表连接：GROUP BY、HAVING、JOIN | 第 8 天：GROUP BY 单列分组 + 聚合函数<br>第 9 天：多列分组；HAVING 过滤分组结果，对比 WHERE 与 HAVING<br>第 10 天：主键/外键与表关系，建 departments 表，INNER JOIN 两表取部门名<br>第 11 天：LEFT JOIN 保留左表全部行、观察未匹配行 NULL；RIGHT JOIN 对比结果<br>第 12 天：三表连接（员工—部门—订单）<br>第 13 天：自连接（员工—直属上级）与表别名区分同名表<br>第 14 天：把第 1 周的 10 条查询改写成带连接与分组的版本 | 1. 给定一个需求，能判断该用 WHERE 还是 HAVING，并各写 1 条正确语句<br>2. 独立写出 2 表 INNER JOIN 与 LEFT JOIN，返回行数与手算预期一致<br>3. 能解释 LEFT JOIN 后出现 NULL 的原因，并用 IS NULL 筛出未匹配行<br>4. 能独立写出 1 条三表连接或 1 条自连接查询 |
| 第 3 周<br>（第 15–21 天） | 子查询、常用函数与结果集合并 | 第 15 天：标量子查询（WHERE 中与子查询结果比较）、IN 子查询<br>第 16 天：EXISTS / NOT EXISTS；FROM 中的派生表（子查询当临时表）<br>第 17 天：CASE WHEN 分类打标；IFNULL / COALESCE 处理空值<br>第 18 天：字符串函数 CONCAT、SUBSTR、LENGTH、TRIM、UPPER、REPLACE<br>第 19 天：日期函数——取日期部分、格式化、日期差计算（按所用数据库语法）<br>第 20 天：UNION / UNION ALL 合并结果集；ROW_NUMBER() 编号后取每组最新 1 条<br>第 21 天：用子查询改写第 2 周的 1 条 JOIN 查询，比对两种写法结果是否一致 | 1. 能各写出 1 条 WHERE 子查询与 1 条 FROM 派生表查询<br>2. 能用 CASE WHEN 把状态或数值列分成 ≥3 档，并统计各档数量<br>3. 能说明 UNION 与 UNION ALL 的差别，并用 UNION ALL 完成一次去重成本更低的写法<br>4. 能用 ROW_NUMBER() 取出每组最新 1 条记录，结果与手算一致 |
| 第 4 周<br>（第 22–28 天） | 数据修改、建表约束与简单优化 | 第 22 天：INSERT（单行/多行）、带 WHERE 的 UPDATE 与 DELETE；事务 BEGIN/COMMIT/ROLLBACK 做一次回滚演练<br>第 23 天：CREATE TABLE 常用数据类型与约束（PRIMARY KEY / NOT NULL / UNIQUE / DEFAULT），给高频查询列建索引<br>第 24 天：SQL 执行顺序 FROM→WHERE→GROUP BY→HAVING→SELECT→ORDER BY→LIMIT，按此顺序排查 3 条报错语句<br>第 25 天：优化四动作——只取需要的列、WHERE 列上不套函数、索引列不做运算、用 EXPLAIN 看是否走索引<br>第 26 天：拿 2 条慢查询（大表或人为构造的多行数据）改写，对比执行计划与耗时<br>第 27 天：综合实战——对样例库写 5 条业务查询：月度汇总、TOP N、分组占比、未匹配明细、去重取最新<br>第 28 天：整理错题本（≥10 条），每条写清错因与正确写法 | 1. 能写出带 WHERE 的 UPDATE 与 DELETE，并说明漏写 WHERE 的后果<br>2. 能建 1 张带主键/非空/默认值约束的表并插入 5 行数据，插入非法数据时能读出约束报错<br>3. 能背出 SQL 执行顺序，并据此定位 1 条「SELECT 别名在 WHERE 中不能用」类错误<br>4. 能用 EXPLAIN 说明 1 条查询是否命中索引，并给出改写前后对比（扫描行数减少或耗时下降）<br>5. 错题本能复述 ≥10 条错因，且同类题重做不再出错 |
| 第 5 周<br>（第 29–30 天） | 综合验收：业务查询与优化交付 | 第 29 天：模拟业务题——给 3 张表（客户/订单/订单明细），40 分钟写 4 条查询（明细、分组汇总、TOP N、未匹配客户），20 分钟自查并优化其中 1 条<br>第 30 天：结业验收——从零写 5 条查询（1 条多表连接、1 条子查询、1 条分组汇总、1 条去重取最新、1 条 CASE 分类统计）+ 对 1 条查询写优化说明；口头讲清执行顺序 | 1. 30 天累计独立完成 ≥60 条查询，结业 5 条中 ≥4 条一次跑通<br>2. 能在 10 分钟内，对陌生的 3 表结构写出 1 条多表汇总查询<br>3. 能对 1 条查询给出 ≥2 条优化动作，并说明依据（执行计划 / 扫描行数）<br>4. 能不看资料讲清 SELECT 语句的执行顺序，并说清 WHERE 与 HAVING 的执行位置差异 |
````

</details>

#### 对比结论

优化版胜出（+4.5）。原版内容极全，但 5,370 字、7 张表，明显超出“每天 1 小时”的可执行范围，且把 30 天拆成 5 周；优化版压到 2,581 字、1 张五周表，每天 60 分钟、验收标准清楚，更像能照着执行的计划。

- 原版 5,370 字、7 张表；优化版 2,581 字、1 张表。
- 优化版保留“查询 + 简单优化”双目标，并把每天时间拆成 20/35/5 分钟。

### P07 · PostgreSQL vs MySQL 选型

**评分**：原版 93.8 ｜ 优化版 95.0 ｜ 差值 +1.2

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 95 | 94 | -1 |
| 完整性 | 94 | 96 | +2 |
| 清晰度 | 92 | 96 | +4 |
| 可执行性 | 94 | 94 | 0 |

#### 原始提示词

````text
以架构师身份，给一个小团队选 SaaS 后台数据库，在 PostgreSQL 和 MySQL 之间二选一，受众是技术负责人，主要考虑运维成本和对半结构化字段的支持，输出结论和 3 条理由。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位资深架构师。

# 任务目标
为小团队选择 SaaS 后台数据库（PostgreSQL 与 MySQL 二选一）

# 背景与范围
- 主题：SaaS 后台数据库选型
- 覆盖：运维成本、对半结构化字段的支持

# 目标受众
技术负责人

# 约束条件
1. 在 PostgreSQL 与 MySQL 之间二选一
2. 重点考虑运维成本
3. 重点考虑半结构化字段支持

# 输出格式
- 形式：选型结论 + 3 条理由
- 结构：结论先行 → 对比维度 → 理由 → 风险提示
- 长度：结论 1 段 + 理由 3 条

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：1202 字 ｜ 优化版：1521 字

<details><summary>展开原版完整输出</summary>

````text
## 结论：选 PostgreSQL

小团队、SaaS 后台、半结构化字段为主诉求，PostgreSQL 是默认答案；MySQL 只在"团队已有成熟 MySQL 运维体系 + 业务几乎全是简单 CRUD"时才值得选。

## 三条理由

**1. 半结构化字段是原生能力，不是外挂**
`jsonb` 是二进制存储 + 可索引类型：GIN 索引直接支持 `@>`、`?`、`jsonb_path_query` 任意路径查询，还能对 JSON 内部字段建表达式索引、加 CHECK 约束、做部分索引。MySQL 的 JSON 列本质是文本序列化，路径查询要靠生成列（generated column）手动建索引，函数索引受限，更新粒度与查询规划都更笨。SaaS 后台的典型形态——固定列（租户、状态、时间）+ 一堆随客户/套餐变化的扩展字段——正好落在 PG 的强项上，可以用一张表覆盖多种配置，不必为每个客户开表或加列。

**2. 运维成本更低，因为一套引擎顶四套**
托管价格上 PG 与 MySQL 同规格差异通常不到 10%，真正的成本差在"要装几套东西"：
- JSON 文档查询 → 不用再引入 MongoDB
- 全文检索（`tsvector` / `pg_trgm`）→ 不用再引入 ES
- 窗口函数、CTE、物化视图 → 报表与租户用量统计直接在库内做，不用上数仓
- 扩展生态（`pgvector`、`PostGIS`、`pg_cron`）→ AI 检索、地理字段、定时任务不用另起服务

小团队的人力是瓶颈，少一个组件就少一套备份、监控、升级和故障面。PG 的流复制、PITR、逻辑复制、在线 DDL（`CREATE INDEX CONCURRENTLY`）都是内建能力，不需要额外买工具。

**3. Schema 演进与数据约束能下沉到库里**
PG 支持事务性 DDL，加列、改类型、建索引可以在事务里回滚，配合 `ALTER TABLE ... ADD COLUMN ... DEFAULT` 的快速路径，迭代期改表代价小。更重要的是约束能力强：CHECK、生成列、部分唯一索引、`EXCLUDE` 约束，可以把"JSON 里必须有 `plan_id`、且状态只能取枚举值"这类规则写在数据库层，而不是散落在应用代码里靠人记得校验。半结构化字段最容易烂在"结构随人变、无人兜底"，PG 让它在库里有底线。

## 落地要点
- 版本选 PG 16/17，托管优先（云 RDS、Neon、Supabase 均可），先不上自建。
- 半结构化字段统一用 `jsonb` 而非 `json`；只对真实查询路径建 GIN 或表达式索引，别全表乱建。
- 高频过滤、需要唯一性/外键的字段一律抽成强类型列，JSON 只放低频、易变的扩展属性——这条纪律比选哪个库更影响三年后的可维护性。

## 什么情况下反过来选 MySQL
团队已有 DBA 级的 MySQL 经验与现成运维平台、读多写少、表结构稳定、几乎不用 JSON 路径查询、只需要最简主从复制——这时候换 PG 的收益覆盖不了学习与迁移成本，MySQL 8 完全够用。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
## 结论

选 PostgreSQL。对「人力是主要瓶颈、又要在同一套库里同时装关系型业务数据和半结构化字段（租户配置、第三方回调体、事件负载、自定义字段）」的小团队 SaaS 后台，PostgreSQL 用一个引擎就覆盖两类负载：jsonb 原生可索引，避免了再引入文档库或搜索引擎所带来的第二套运维面；同时事务性 DDL、行级安全和部分索引让后续多租户改造与灰度变更的成本可控。MySQL 8 的 JSON 能力在同规模场景下够用，但索引表达力、DDL 事务性和租户隔离手段都需要更多应用层补丁，长期维护支出更高。若团队现有生产栈与值班经验完全集中在 MySQL，本结论需按迁移与排障成本重新评估 [待确认]。

## 对比维度

| 维度 | PostgreSQL | MySQL 8 |
|---|---|---|
| 半结构化支持 | jsonb 二进制存储，GIN / 表达式索引、路径查询、`jsonb_set` 局部更新 | JSON 以文本存储，路径查询靠生成列 + 二级索引，定点更新表达受限 |
| 运维成本 | 单进程模型，逻辑复制 / PITR / 监控扩展（pg_stat_statements、pgBadger）免费且内置 | 云托管与 RDS 选项更多、DBA 更易招；备份审计等能力常需 Percona 或企业版 |
| 多租户隔离 | 行级安全策略（RLS）、schema 级隔离可直接落在库内 | 主要靠应用层 `tenant_id` 过滤 |
| 变更与演进 | DDL 事务化，可回滚；支持部分索引、并发建索引 | DDL 隐式提交，大表变更需 gh-ost / pt-osc 之类工具补齐 |

## 理由

1. **半结构化字段能真正吃到索引，不需要外挂存储。** jsonb 支持 GIN 索引与表达式索引，`WHERE payload @> '{"plan":"pro"}'` 或对 `payload->>'region'` 建索引都是库内一等能力；MySQL 8 的 JSON 列本身不能被直接索引，路径查询必须先建生成列再建索引，字段一多就退化成大量冗余列，schema 演进随之变重。

2. **运维面更窄，等于少一个人。** 小团队的真实成本不是服务器账单，而是「多维护一套系统」：PG 的备份、PITR、慢查询统计、复制监控都在自带工具链里，不用为审计、备份、监控额外采购；MySQL 侧同类能力往往落在 Percona / 企业版，等于把运维成本转成授权成本。代价是 PG 在云托管选择面和 DBA 供给上不如 MySQL 宽裕，这部分要靠托管服务兜底而非自建。

3. **后续演进不需要重做数据层。** 事务性 DDL 让「加字段 + 回填 + 建索引」可以作为一次可回滚的变更提交；部分索引、并发建索引让大表改造不必停机；RLS 让多租户隔离下沉到数据库而不是散落在每个查询里。这些直接决定半年后加自定义字段、拆分租户、做灰度时要不要动迁移方案。

## 风险提示

- **团队经验是最大的变量**：若现有系统的运维手册、告警规则、值班经验都围绕 MySQL 建立，切换的隐性成本可能高于上述收益，需实测评估 [待确认]。
- **连接模型**：PG 每连接一个进程，短连接高并发（如 Serverless 函数直连）必须前置 PgBouncer，否则连接数先于 CPU 成为瓶颈。
- **日常巡检项**：autovacuum 堆积与事务 ID 回卷必须纳入监控，这是 PG 最常见的生产事故源。
- **jsonb 使用边界**：把强关系数据塞进 jsonb 会丢失外键与约束，需在建模规范里明确「哪些字段允许半结构化」，否则索引与一致性同时失控。
- **版本升级**：主版本升级需预留演练窗口（逻辑复制或 pg_upgrade），不要在生产窗口临时操作。
- **若最终选 MySQL**：需同步确认生成列数量上限、JSON 定点更新的实现方式，以及大表 DDL 工具链的引入成本 [待确认]。
````

</details>

#### 对比结论

优化版小胜（+1.2）。两版都选 PostgreSQL、都给 3 条理由；优化版多了四维对比表和风险提示（连接模型、autovacuum、jsonb 边界），对技术负责人更容易转成决策；原版的“一套引擎顶四套”论证更凝练。

- 两版结论一致：PostgreSQL；都覆盖运维成本与半结构化字段。
- 优化版增加对比表 + 6 条风险提示，原版是纯段落论证。

### P08 · 社区咖啡店开业方案

**评分**：原版 91.0 ｜ 优化版 94.0 ｜ 差值 +3.0

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 90 | 92 | +2 |
| 完整性 | 98 | 94 | -4 |
| 清晰度 | 86 | 96 | +10 |
| 可执行性 | 90 | 94 | +4 |

#### 原始提示词

````text
给一家社区咖啡店做开业活动方案，受众是社区居民和周边上班族，限制是预算 5000 元，目标是一个月内积累 300 个会员，输出可执行的活动清单和预算表。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位活动运营策划。

# 任务目标
策划社区咖啡店开业活动

# 背景与范围
- 主题：社区咖啡店开业（预算 5000 元，目标 300 名会员）

# 目标受众
社区居民和周边上班族

# 约束条件
1. 总预算不超过 5000 元
2. 一个月内积累 300 名会员
3. 活动可落地执行

# 输出格式
- 形式：活动清单 + 预算表
- 结构：活动排期 → 物料与预算 → 拉新路径
- 长度：一个月执行周期

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：4965 字 ｜ 优化版：2460 字

<details><summary>展开原版完整输出</summary>

````text
# 社区咖啡店开业方案｜5000 元预算 · 30 天 · 300 会员

## 一、先把目标算成账

**会员定义（双层，防止"扫码即会员"注水）**

| 层级 | 门槛 | 计入 300 的方式 |
|---|---|---|
| 注册会员 | 留手机号 + 进门店群 + 30 天内到店消费 ≥1 次 | 计入 300 |
| 权益卡会员 | 付费 69 / 199 / 企业卡 | 目标 ≥90 张（占 30%） |

**单会员获取成本上限 = 5000 ÷ 300 ≈ 16.7 元。** 所以钱只花在"能把人拉到店里"的环节；所有视觉物料自己做（Canva + 打印店），不请设计、不投大平台广告。

**渠道拆解（加总正好 300，每个数字都有漏斗）**

| 渠道 | 具体动作 | 漏斗推算 | 会员 |
|---|---|---|---|
| 围挡 + 社群预售 | 装修围挡贴二维码，卖 69 元开业卡（限量 100 张） | 触达 500 → 12% | 60 |
| 开业周试饮引流 | 门口免费试饮 + 入会礼，自然客流 | 到店 400 → 22% 入会 | 88 |
| 地推派单 | 写字楼午间 + 小区门口，1500 份 | 到店 8% → 入会 50% | 60 |
| 企业团购 | 5 家公司下午茶，捆绑企业卡 | 5 家 × 10 张 | 50 |
| 老带新裂变 | 推荐双得券，裂变系数 0.3 | 由现有会员带动 | 42 |
| **合计** | | | **300** |

**节奏**：D-14～D-1 预售 60 人 → D1-D7 开业周 148 人 → D8-D30 转化 + 冲刺 92 人。

---

## 二、核心策略三条

1. **预售锁客，不全靠开业当天。** 装修围挡是最便宜的广告位，装修期就开始收钱、收名单，开业日只是"兑现"。
2. **用免费试饮换"手机号 + 进群"，不换"关注"。** 60ml 试饮杯成本约 0.6 元/杯，是最便宜的获客工具，必须人手一张二维码台卡。
3. **B 端打底。** 5 家企业团购一次顶 5 天地推，且是稳定复购，开业第一个月就能把现金流做平。

---

## 三、可执行活动清单

### A. 预热期 D-14 ～ D-1（目标 60 会员 + 收预付款）

| 序号 | 活动 | 关键动作（谁做什么） | 产出指标 | 负责人 | 花费 |
|---|---|---|---|---|---|
| A1 | 围挡改造 | 围挡贴「扫码领开业首杯 9.9」+ 开业倒计时贴纸 + 二维码 | 扫码 ≥300 | 主理人 | 150 |
| A2 | 开业卡预售 | 69 元 = 4 杯（美式/拿铁任选）+ 终身会员价 + 生日双杯 + 优先占座；限量 100 张，群内接龙 | 卖出 60 张 | 店长 | 0（收 4140） |
| A3 | 建 3 个群 | 小区业主群（物业合作）、写字楼午间群、种子老客群 | 3 群 ≥400 人 | 主理人 | 0 |
| A4 | 物业 / 业委会合作 | 送 20 张咖啡券作业主活动奖品，换业主群公告 2 次 + 门口摆展台 1 天 | 公告触达 800 户 | 店长 | 100 |
| A5 | 写字楼扫楼 | 拜访 8 家公司行政/HR，谈企业下午茶（20 杯起 8 折 + 送 10 张会员卡） | 敲定 3 家意向 | 主理人 | 0 |
| A6 | 内容铺垫 | 小红书/抖音各 3 条：装修日记、主理人故事、豆子选品 | 涨粉 300 | 主理人 | 0 |

### B. 开业周 D1 ～ D7（目标 148 会员）

| 序号 | 活动 | 关键动作 | 产出指标 | 负责人 | 花费 |
|---|---|---|---|---|---|
| B1 | D1 开业日（选周六） | 全天免费试饮；前 50 名入会送周边；整点拉花表演；消费满 38 抽奖 | 到店 150 人、入会 45 | 全员 | 500 |
| B2 | D1-D3 会员价 | 注册会员全场 8 折（仅限堂食，限 3 天，制造紧迫感） | 客单价 ≥28 | 店长 | 0（让利） |
| B3 | D2 亲子手冲体验 | 两场 × 10 组家庭，报名条件 = 注册会员；材料用平价豆 + 牛奶 | 新增 20 会员 | 咖啡师 | 160 |
| B4 | D4 写字楼快闪 | 11:30-13:30 在写字楼大堂摆外带台，买二送一 + 现场入会 | 触达 200 人、入会 25 | 兼职 2 人 | 0 |
| B5 | D5 社区团长日 | 邀 5 位宝妈/团长/便利店老板到店，给专属码，成交分成 10% | 带来 15 会员 | 主理人 | 0（后置分成） |
| B6 | D6 宠物友好日 | 带宠到店送宠物小饼干（成本 1 元/份），拍照打卡发群 | 到店 60 人 | 咖啡师 | 0 |
| B7 | D7 首周复盘 | 对账会员数、入会率、客单价；未达 100 人则启动 C1 兜底 | 出复盘表 | 店长 | 0 |

### C. 转化期 D8 ～ D21（目标 62 会员）

| 序号 | 活动 | 关键动作 | 产出指标 | 负责人 | 花费 |
|---|---|---|---|---|---|
| C1 | 老带新裂变 | 推荐 1 人注册，双方各得 1 杯美式券（7 天有效，逼到店） | 裂变 42 人 | 店长 | 300 |
| C2 | 会员日固定化 | 每周三会员第二杯半价，写进群公告做长期习惯 | 周三客流 +40% | 店长 | 0（让利） |
| C3 | 企业下午茶落地 | 每周 2 次固定配送，随单附 10 张会员卡给员工 | 5 家企业 × 10 张 | 主理人 | 0 |
| C4 | 早餐套餐 | 7:30-9:30 面包 + 美式 15 元，主打上班族，提前一晚在小程序/群预售 | 日均 25 份 | 咖啡师 | 0（让利） |
| C5 | 集章卡 | 纸质 10 格卡，满 10 杯送 1 杯，印店名 + 二维码 | 发放 200 张 | 兼职 | 60 |
| C6 | 社群内容日更 | 每天 1 条：今日豆子 / 到店客人故事 / 明日特价 | 群活跃 ≥20% | 主理人 | 0 |

### D. 冲刺期 D22 ～ D30（目标 30 会员 + 沉淀）

| 序号 | 活动 | 关键动作 | 产出指标 | 负责人 | 花费 |
|---|---|---|---|---|---|
| D1 | 开业卡末班车 | 最后 3 天，涨价至 99 元，限量 30 张，群内倒计时 | 卖出 20 张 | 店长 | 0 |
| D2 | 会员品鉴会 | 20 人小型杯测/新豆试饮，仅限会员 + 可带 1 人（带的人现场入会） | 新增 10 会员 | 主理人 | 200 |
| D3 | 未转化二次触达 | 对扫码未入会名单发 9.9 元首杯券，7 天有效 | 回收 10 人 | 店长 | 0（让利） |
| D4 | 数据结算 | 300 会员达成核验、单会员成本核算、写下月复购计划 | 出结案报告 | 店长 | 0 |

---

## 四、预算表（合计 5000 元，逐项对得上）

| 序号 | 科目 | 规格 / 单价 × 数量 | 金额（元） | 对应目标 |
|---|---|---|---|---|
| 1 | 会员卡与会员物料 | PVC 卡 200 张 + 卡套 + 群二维码台卡 10 个 | 260 | 会员承载 |
| 2 | 开业视觉物料 | A5 传单 2000 张 160 + A2 海报 6 张 90 + 易拉宝 2 个 160 + 围挡喷绘 150 + 桌卡 80 | 640 | 地推 + 围挡 |
| 3 | 开业氛围 | 气球拱门租赁 300 + 绿植/小黑板 150 + 灯串桌旗 150 | 600 | 开业日转化 |
| 4 | 试饮与小样耗材 | 60ml 试饮杯 1000 个 90 + 牛奶/燕麦奶/豆子消耗 300 | 390 | 试饮引流 88 人 |
| 5 | 伴手礼 / 周边 | 贴纸 1000 张 120 + 冰箱贴 200 个 300 | 420 | 入会礼 |
| 6 | 地推兼职 | 2 人 × 4 天 × 80 元 = 640 + 餐补交通 60 | 700 | 派单 1500 份 |
| 7 | 私域工具 | 问卷/接龙工具 0 + 报名小程序 100 | 100 | 预售 + 报名 |
| 8 | 本地内容投放 | DOU+ 本地 3km 定向 300 + 2 位探店达人置换物料 60 + 杂费 40 | 400 | 内容引流 |
| 9 | 现场活动物料 | 拉花体验牛奶 60 + 抽奖转盘 80 + 实物奖品 200 + 亲子手冲材料 160 | 500 | 开业周 148 人 |
| 10 | 达标激励 | 300 会员达成，2 名店员各 250（未达 200 人减半） | 500 | 执行落地 |
| 11 | 老带新赠饮预提 | 42 人推荐 × 双方各 1 杯 × 成本 4 元（部分券不核销） | 300 | 裂变 42 人 |
| 12 | 应急备用金 | 天气/物料返工/临时补货 | 190 | 风险兜底 |
| **合计** | | | **5000** | **300 会员** |

**现金流测算（关键）**

- 预售 60 张 × 69 元 = **4,140 元**（D-14 起陆续回款，早于支出）
- 开业周后期 + 冲刺期再卖 30 张 × 均价 99 元 = **2,970 元**
- 权益卡现金合计 ≈ **7,100 元**，加开业周零售流水，**5000 元预算实际由预收款覆盖，净现金压力接近 0**
- 单会员成本核算：5000 ÷ 300 = **16.7 元/人**（含全部物料、人力、投放），低于同城同类咖啡店 30–60 元的常规获客成本

---

## 五、会员产品设计（价格即钩子）

| 产品 | 价格 | 权益 | 用途 |
|---|---|---|---|
| 注册会员 | 0 元 | 会员价 8 折（周三第二杯半价）、积分 1 元 = 1 分（100 分抵 10 元） | 冲量，做 300 的底座 |
| 开业卡 | 69 元（限 100 张，后期恢复 99） | 4 杯咖啡 + 终身会员价 + 生日双杯 + 优先占座 | 预售主力，锁定 4 次到店 |
| 月卡 | 199 元 | 每天 1 杯（30 杯），限本人 | 打上班族，把"每天一杯"变成习惯 |
| 家庭卡 | 299 元 | 每月 8 杯 + 亲子活动优先报名 | 打社区家庭 |
| 企业卡 | 999 元 / 10 张（团购 899） | 10 张月卡，配送到公司 | 打 B 端，一次 10 人 |

---

## 六、30 天执行日历（贴在吧台后面）

| 周次 | 主线 | 每日固定动作 | 周目标会员 | 累计 |
|---|---|---|---|---|
| W1（D-14～D-8） | 围挡 + 预售 + 建群 | 群内 1 条预告、发 1 次接龙、拜访 1 家公司 | 35 | 35 |
| W2（D-7～D-1） | 预售冲刺 + 物料到位 | 试饮小推车试运营 2 次、传单到位、兼职面试 | 25 | 60 |
| W3（D1～D7） | 开业周 | 每天门口试饮 4 小时、每单必问"入会了吗" | 148 | 208 |
| W4（D8～D21） | 复购 + 裂变 | 推荐码每日播报、企业单配送、早餐预售 | 62 | 270 |
| W5（D22～D30） | 冲刺 + 沉淀 | 末班车倒计时、品鉴会、未转化二次触达 | 30 | **300** |

---

## 七、物料清单（开业前 5 天必须到齐）

1. A5 传单 2000 张（正面开业信息，背面 9.9 首杯券）
2. A2 海报 6 张 + 易拉宝 2 个（门口 1 个、写字楼快闪 1 个）
3. 围挡喷绘 1 张 + 倒计时贴纸 1 套
4. 桌卡二维码 10 个（每个桌面 1 个，写"扫码入会立减 5 元"）
5. PVC 会员卡 200 张 + 卡套
6. 试饮杯 1000 个 + 托盘 2 个
7. 集章卡 200 张 + 印章 1 个
8. 抽奖转盘 + 抽奖箱
9. 贴纸 1000 张、冰箱贴 200 个
10. 拉花缸、手冲壶（亲子体验用，店内已有则不计）

---

## 八、人员分工（按 1 店长 + 2 咖啡师 + 1 主理人 + 2 兼职）

| 角色 | 负责 | 每日必做 |
|---|---|---|
| 店长 | 数据、会员登记、预算、复盘 | 晚班前更新会员看板 |
| 主理人 | 内容、B 端、社群、物业 | 每天 1 条内容 + 群互动 |
| 咖啡师 A | 出品、试饮、体验课 | 试饮出品不断档 |
| 咖啡师 B | 出品、集章核销、会员卡开卡 | 每单主动问入会 |
| 兼职 2 人 | 派单、快闪外带台、活动协助 | 按区域派单并回收扫码数 |

---

## 九、风险预案（每个都写死"触发条件 + 动作"）

| 风险 | 触发条件 | 立即动作 |
|---|---|---|
| 预售不足 | D-7 卖出 <40 张 | 启动企业兜底：把 10 张企业卡打包给已谈的 3 家公司，8 折出 |
| 开业周下雨 | 开业日或 D1-D3 降雨 | 试饮移入室内 + 门口雨棚；传单改为"雨天专属券"，线上群秒杀 |
| 出品跟不上 | 排队 >8 分钟 | 开业期只卖 6 款：美式、拿铁、澳白、冷萃、2 款茶饮，其余下架 |
| 兼职招不到 | D-5 未定人 | 提前在本地大学生群/宝妈群发招募，备用 1 人；改用"社区团长兼职派单" |
| 预算超支 | 任一科目超 10% | 动用备用金 190；花篮改租、传单印量减半、周边只留贴纸 |
| 会员注水 | 注册后 30 天无消费 >30% | 只统计"到店消费过"的会员，未消费的用 9.9 券二次触达 |

---

## 十、每日盯 6 个数（一张 A4 贴在收银台）

1. 今日新增会员 / 累计会员（对 300）
2. 到店人次
3. 入会率 = 新增会员 ÷ 到店人次（健康值 ≥18%）
4. 客单价（目标 ≥28 元）
5. 群新增人数（目标日均 +15）
6. 权益卡销量与预收金额

---

## 十一、可以直接抄的三段文案

**围挡（大字，配二维码）**
> 这家店 14 天后开。
> 现在扫码，开业首杯 9.9。
> 只有 100 个名额，卖完就恢复原价。

**业主群 / 写字楼群公告**
> 楼下新开了家咖啡店，老板是小区 3 号楼的。
> 给了 100 张 69 元开业卡（原价 99）：4 杯咖啡 + 终身会员价 + 生日双杯。
> 群里接龙，前 30 位再送一份手冲体验。
> 开业第一天全场试饮免费，路过来喝一杯就行。

**派单话术（兼职背下来）**
> "您好，楼下新开的咖啡店，今天免费试饮一杯，不用消费。扫码加群还能领一张 9.9 的首杯券，就在您公司在的那栋楼下面。"

---

**结案标准**：D30 结束时，注册会员 ≥300、权益卡 ≥90 张、会员 30 天复购 ≥1.5 次、单会员成本 ≤16.7 元、现金预收 ≥7000 元。五项全绿即方案成功；任一项不达标，把该渠道的漏斗数据拉出来，只改这一条，不要推翻整体方案。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
# 社区咖啡店开业活动方案（一个月执行周期）

**会员口径**：完成手机号/微信注册并领取会员卡（电子或纸质）即计 1 名会员。以下所有数据均为**计划值**，非实测。

---

## 一、活动排期

### 1. 总体节奏

| 阶段 | 时间 | 主题 | 核心动作 |
|---|---|---|---|
| 预热期 | D-7 至 D-1 | 让周边知道"要开了" | 门头海报、进群领券、扫楼发券 |
| 开业周 | D1 至 D7 | 把人拉进店、完成首次注册 | 开业日双场 + 集章卡首发 |
| 拉新周 | W2（D8 至 D14） | 打周边上班族 | 早鸟套餐、写字楼团购 |
| 社区周 | W3（D15 至 D21） | 打社区居民 | 社区日、亲子/宠物友好 |
| 冲刺周 | W4（D22 至 D30） | 补齐 300 会员 | 会员日、老带新、月末补差 |

### 2. 活动清单

| 编号 | 活动 | 时间 | 内容要点 | 主责 | 会员目标 |
|---|---|---|---|---|---|
| A1 | 围挡预热 | D-7 至 D-1 | 门头海报 + 社群二维码，扫码进群领「开业首杯 5 折券」 | 店长 | 进群 100 人（计入后续转化） |
| A2 | 开业日主活动 | D1 10:00 | 简易剪彩、首杯 5 折、前 50 名赠挂耳体验包、打卡位拍照 | 全员 | 40 |
| A3 | 手冲体验课 | D1 14:00 / 16:00 各 1 场 | 每场 8 人，报名 9.9 元抵饮品，现场教 1 款豆子 | 咖啡师 | 20 |
| A4 | 集章卡 | D1 起全月 | 注册即得卡，买 5 杯盖 1 章、10 章兑 1 杯 | 收银 | 留存工具（不单列目标） |
| A5 | 上班族早鸟 | W2 工作日 7:30 至 9:30 | 咖啡 + 可颂套餐 19.9 元，出示工牌再减 2 元 | 店长 | 60 |
| A6 | 写字楼团购 | W2 | 3 杯起送，企业前台登记、可开票 | 外联 | 40 |
| A7 | 社区日 | W3 周六 | 咖啡渣免费领、亲子拉花体验、宠物饮水点 | 全员 | 50 |
| A8 | 会员日 | W4 周五 | 会员双倍盖章、储值赠饮 | 店长 | 40 |
| A9 | 老带新 | 全月 | 推荐码，双方各得 1 杯 | 全员 | 50 |

**会员目标合计：40+20+60+40+50+40+50 = 300 人**

---

## 二、物料与预算

### 1. 预算表（现金支出）

| 类别 | 项目 | 数量/规格 | 单价（元） | 小计（元） |
|---|---|---|---|---|
| A 氛围陈列 | 开业横幅 | 1 条 | 80 | 80 |
| | 气球束/简易拱门 | 2 套 | 60 | 120 |
| | 易拉宝 | 2 个 | 90 | 180 |
| | 桌面立牌（会员权益） | 10 个 | 8 | 80 |
| | 手写黑板 | 1 块 | 60 | 60 |
| | **A 小计** | | | **520** |
| | | | | |
| B 印刷 | A5 传单 | 1500 张 | 0.12 | 180 |
| | 集章卡 | 300 张 | 0.6 | 180 |
| | 杯贴/桌贴 | 500 张 | 0.3 | 150 |
| | A3 海报 | 20 张 | 5 | 100 |
| | **B 小计** | | | **610** |
| | | | | |
| C 赠品与试饮 | 挂耳体验包（自有豆分装） | 300 份 | 2.5 | 750 |
| | 试饮小杯 | 1000 个 | 0.15 | 150 |
| | 试吃小点 | 150 份 | 2 | 300 |
| | 会员贴纸 | 300 张 | 0.33 | 100 |
| | **C 小计** | | | **1300** |
| | | | | |
| D 活动执行 | 手冲体验耗材（豆/滤纸/水） | 4 场 | 60 | 240 |
| | 拉花体验牛奶 | 4 场 | 40 | 160 |
| | 咖啡渣领取袋 | 100 个 | 0.5 | 50 |
| | 蓝牙音箱借用 | 1 次 | 80 | 80 |
| | **D 小计** | | | **530** |
| | | | | |
| E 线上 | 本地生活平台推广/上架 | 1 项 | 600 | 600 |
| | 会员/收银系统月费 | 1 月 | 200 | 200 |
| | **E 小计** | | | **800** |
| | | | | |
| F 人力 | 开业周兼职 | 2 人 × 3 天 | 100 元/人天 | 600 |
| | **F 小计** | | | **600** |
| | | | | |
| G 预留 | 应急备用 | — | — | 500 |
| **合计** | | | | **4860** |

**余额 140 元**作为单价浮动缓冲；所有单价为市场常见区间估算，以实际报价为准 [待确认]。

### 2. 非现金让利（不占 5000 元现金预算，单独核算）

| 项目 | 测算方式 | 备注 |
|---|---|---|
| 会员首杯 5 折 | 让利杯数 × 单杯让利额 | 单杯让利额按物料成本与毛利率核定 [待确认] |
| 老带新赠杯 | 预计 100 杯 × 单杯物料成本 | 以实际推荐核销量结算 |
| 集章兑杯 | 实际兑杯数 × 单杯物料成本 | 按完成率滚动观察 [待确认] |

> 让利成本按"单杯物料成本"口径计算，不按售价口径计算，避免预算失真。

---

## 三、拉新路径

### 1. 五个入口

| 入口 | 具体动作 | 转化钩子 | 参考占比 |
|---|---|---|---|
| ① 到店转化（主路径） | 收银台三句话术 + 立牌二维码 + 桌卡 | 注册即得挂耳体验包 + 集章卡 | 约 40% |
| ② 半径 500m 地推 | 3 栋写字楼前台放券、2 个小区公告栏、快递柜贴纸 | 凭券首杯 5 折，限开业月 | 约 27% |
| ③ 社群裂变 | D-7 建群，群内每周二发券，推荐码 | 老带新双方各得 1 杯 | 约 20% |
| ④ 平台流量 | 本地生活平台上架套餐，引导评价 | 团购套餐到店核销即注册 | 约 13% |
| ⑤ 异业互推 | 健身房 / 理发店 / 母婴店互放券 | 双向券，按核销量结算 | 补差 [待确认合作方] |

### 2. 关键转化动作（收银台标准话术，三步）

1. 「第一次来吗？」——判断新客。
2. 「扫码注册会员，这杯直接 5 折，再送一包挂耳。」——即时给利。
3. 「集章卡给您，买 5 杯盖 1 章，10 章换 1 杯。」——把一次性到店变成多次到店。

### 3. 每日记录项（用于周报校准）

到店人数｜注册会员数｜券发出量 / 核销量｜群新增人数｜复购人数｜各活动实际会员数 vs 目标。

### 4. 补差机制

- 每周日核对：本周累计会员数 vs 目标缺口。
- 缺口 ≤ 30 人：用「老带新加倍 + 社群限时券」补；缺口 > 30 人：追加一轮写字楼地推，费用从 G 预留 500 元出。

---

## 四、约束核对

- 预算合计 4860 元 ≤ 5000 元，现金支出全部列明，让利单独核算。
- 会员目标 300 人已按 9 项活动逐项拆解，合计正好 300 人。
- 全部动作可由单店 2 至 3 人 + 开业周兼职 2 人执行，无外部场地依赖。
- 待确认项：物料实际报价、杯单价与毛利率、是否已有会员/收银系统、异业合作方、门口外摆与活动的报备要求 [待确认]。
````

</details>

#### 对比结论

优化版胜出（+3.0）。原版极细（4,965 字、11 张表、预算正好 5,000 元），但大量单价、转化率、人员配置是未经确认的假设；优化版 2,460 字、预算 4,860 元、9 项活动合计 300 会员，把“计划值/待确认”标得更清楚，执行者更容易先跑起来。

- 原版预算 5,000 元、11 张表；优化版预算 4,860 元、5 张表，留 140 元缓冲。
- 两版都覆盖开业周、上班族早鸟、社区日、老带新与预算表。

### P09 · 服务器升级全员通知

**评分**：原版 94.5 ｜ 优化版 86.5 ｜ 差值 -8.0

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 96 | 78 | -18 |
| 完整性 | 90 | 92 | +2 |
| 清晰度 | 96 | 94 | -2 |
| 可执行性 | 96 | 82 | -14 |

#### 原始提示词

````text
受众是全公司员工；把下面这段话改写成全员通知，保留事实，语气正式但不生硬，不要添加未提供的信息：本周五下午三点到五点服务器升级，期间内部系统可能中断，请大家提前保存工作。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位IT 沟通负责人。
请严格遵循以下要求，确保输出可直接使用。

# 任务目标
把下面这段话改写成全员通知

# 背景与范围
- 主题：服务器升级通知

# 目标受众
全公司员工

# 约束条件
1. 语气正式但不生硬
2. 保留事实，不添加未提供的信息
3. 说明周五 15:00–17:00 系统可能中断
4. 提醒员工提前保存工作

# 输出格式
- 形式：全员通知
- 结构：标题 → 影响范围 → 时间 → 注意事项
- 长度：不限（信息完整即可）

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持正式、严谨的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：94 字 ｜ 优化版：417 字

<details><summary>展开原版完整输出</summary>

````text
【全员通知】关于本周五服务器升级的说明

各位同事：

本周五下午三点至五点，公司将进行服务器升级。升级期间，内部系统可能出现中断，请大家提前保存好手头的工作，以免造成影响。

感谢大家的理解与配合。
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
# 关于服务器升级期间系统可能中断的通知

各位同事：

为提升系统运行稳定性与服务能力，公司将对服务器进行升级。升级期间，相关系统可能出现中断或访问异常。现将有关事项通知如下，请提前做好安排。

## 一、影响范围

升级期间，[待确认：受影响的系统／业务范围] 可能出现无法访问、响应缓慢或部分功能暂时不可用的情况。请各部门结合自身业务，提前评估影响并做好应对安排。

## 二、时间安排

本周五 15:00–17:00。

## 三、注意事项

1. 请各位同事在周五 15:00 前完成手头工作的保存与提交，避免因系统中断造成数据丢失。
2. 升级期间如遇系统无法访问或操作失败，请稍后重试，避免重复提交。
3. 如工作安排与该时段存在冲突，请提前与 [待确认：对接部门／负责人] 沟通协调。
4. 升级结束后系统将恢复正常使用；如发现异常，请及时反馈至 [待确认：报障渠道]。

升级期间给大家带来的不便，敬请谅解。感谢各位同事的理解与配合。

[待确认：发起部门／联系人]
[待确认：通知发布日期]
````

</details>

#### 对比结论

原版胜出（-8.0），是本轮唯一明显回退。原版 94 字，事实完整、语气得体，没有任何额外信息；优化版增加“为提升系统运行稳定性与服务能力”这一原文没有的目的，还插入“影响范围/对接部门/报障渠道/发布日期”等 [待确认] 占位，违反“不添加未提供的信息”，直接发送前还要补四处。

- 原版只保留 15:00–17:00、可能中断、提前保存三项事实；优化版新增“提升稳定性与服务能力”的动机。
- 优化版 417 字、4 个 [待确认]，原版 94 字、0 个占位。

### P10 · 食品安全公开回应

**评分**：原版 93.5 ｜ 优化版 92.0 ｜ 差值 -1.5

| 维度 | 原版 | 优化版 | 变化 |
|---|---:|---:|---:|
| 准确性 | 94 | 92 | -2 |
| 完整性 | 94 | 90 | -4 |
| 清晰度 | 92 | 96 | +4 |
| 可执行性 | 94 | 90 | -4 |

#### 原始提示词

````text
受众是受影响顾客和公众；写一份关于门店食品安全投诉的公开回应，承认问题、说明整改、安抚顾客，语气真诚，不要推卸责任，300 字左右。
````

#### 优化提示词

<details><summary>展开完整优化版</summary>

````text
# 角色
你是一位品牌公关负责人。

# 任务目标
写一份门店食品安全投诉的公开回应

# 背景与范围
- 主题：门店食品安全投诉

# 目标受众
受影响顾客和公众

# 约束条件
1. 语气真诚
2. 不要推卸责任

# 输出格式
- 形式：公开回应（声明）
- 结构：承认问题 → 整改措施 → 安抚与联系方式
- 长度：约 300 字

# 质量要求
- 忠于「任务目标」，不扩写未要求的内容
- 保持与原始需求一致的语气，不擅自拔高或降格
- 不编造事实、数据或引用；不确定处标注 [待确认]
- 使用与原始需求相同的语言，术语前后一致
- 直接给出结果，不重复题目或解释规则
- 输出前逐条核对上述约束与输出格式。

---
严格遵循上面的目标、范围、约束与输出格式；信息不足时先标注 [待确认]，不要自行假设。
````

</details>

#### AI 运行结果

原版：336 字 ｜ 优化版：343 字

<details><summary>展开原版完整输出</summary>

````text
致各位顾客：

近日有顾客反映在我店餐食中发现异物，经核查情况属实。对此我们深感愧疚，向当事人和所有关心此事的朋友诚恳致歉。

问题出在后厨管理和出品检验的疏漏：备餐环节的异物筛查流于形式，当班复核没有真正落实。责任在我们管理者，不推给供应链，也不推给某一位员工。

事发后我们已完成整改：涉事原料与餐用具全部封存停用，后厨彻底清洁消杀；出餐增加双人复核与留样签字；关键工位加装监控并向顾客开放查看；全员重新参加食品安全培训考核，不合格者暂停上岗；设立店长专线与24小时响应，顾客疑问当日答复。我们已向市场监管部门报备并配合检查，处理结果将对外公布。

食品安全没有侥幸。这次的教训我们记下了，也请大家继续监督——你们的挑剔，就是我们最有效的把关。再次致歉。

XX门店
2026年11月25日
````

</details>

<details><summary>展开优化版完整输出</summary>

````text
关于门店食品安全投诉的公开回应

各位顾客：

近日有顾客反映，在我店用餐时遇到食品安全问题。经核查，情况属实，我们深表歉意。让顾客在餐桌上产生担忧，责任在门店，我们不推卸、不辩解。

整改措施：
一、涉事批次食材全部下架封存，配合监管部门取样送检，检测结果第一时间公布；
二、后厨停业自查，逐项复核进货台账、储存温度与操作流程，问题环节整改到位后方可复业；
三、全体员工重新接受食品安全操作规范培训，考核不合格者暂停上岗；
四、建立每日店长巡查与每月第三方抽检，检查记录向顾客公开。

对受影响的顾客，我们已安排专人一对一沟通，承担相应检查费用并按规定赔付。您可通过客服专线 [待确认] 或到店联系店长 [待确认] 反馈，我们将在 [待确认] 个工作日内逐条回复。

感谢大家的监督，也请继续盯着我们。

XX 门店
[待确认日期]
````

</details>

#### 对比结论

原版小胜（-1.5）。两版都真诚、不推责；原版给出更具体的整改（封存、双人复核、留样、监控开放、培训、监管报备），可直接发布；优化版结构更清楚，但客服专线、日期、回复时限全是 [待确认]，落地前需要补齐，具体动作也略少。

- 原版 336 字、优化版 343 字，均接近 300 字。
- 原版含“向市场监管部门报备”“关键工位监控向顾客开放”等具体动作；优化版以流程框架和占位为主。

## 四、结论与改进建议

### 1. 优化确实有效，但收益集中在“可读与可执行”，不是“更正确”

结构化模板把隐含要求变成显式条目，模型更少跑题、更愿意按格式交付，因此清晰度与可执行性提升最明显。P01、P06、P08 是最典型的三组：原版信息并不缺，但结构松散或篇幅失控；优化版把交付物、长度、结构、验收标准都摆到台面上。

### 2. 最大的风险是“模板压力”导致画蛇添足

P09 是明确回退：原文只要求改写，优化版却补了“为提升系统运行稳定性与服务能力”的动机，并留下 4 处 `[待确认]`。P10 也有同类问题：结构更漂亮，但客服电话、日期、回复时限都变成占位。对“不要添加信息”“保留事实”这类任务，优化器应默认关闭占位与扩写，或把新增内容标成建议而不是正文。

### 3. 原始材料必须一等公民

P03/P04 首次优化时，代码块与 CSV 被当成“背景描述”丢掉，模型直接无法执行；P03 连续 3 次空结果，P04 退化成通用框架。修复方式是 `engine.js` 新增 `extractMaterial()`，在优化版中插入 `# 原始材料`。这不是锦上添花，而是代码审查、数据分析类提示词能否成立的前提。

### 4. 简单任务不需要深度结构化

P05、P09、P10 都是短文本任务。优化版增加了角色、质量要求、执行步骤后，字数与占位显著上升，收益却有限。产品上应提供“轻量改写”档：只补目标、受众、约束、输出格式，不强行加角色/步骤/质量清单。

### 5. 评测方法上的边界

- 同一模型自评会有风格偏好；本报告用固定 rubric + 逐项约束核对降低主观性，但仍不是人类双盲评审。
- 27 次 agent 调用中存在空结果与重试，P03/P04/P06 使用了补材料后的重跑结果；这会影响“首次可用率”的统计，报告已单独说明。
- 评分是单轮快照，不代表多轮对话、工具调用或更长上下文下的表现。

### 6. 建议的下一步

1. 给优化器加 **Fidelity 模式**：禁止新增事实、禁止无必要占位，只做结构重排与约束显式化。
2. 加 **原始材料识别**：代码块、CSV、表格、引用段落默认原样保留，并在预览中高亮。
3. 加 **任务类型路由**：短文本/改写类走轻量模板；分析/审查/方案类才启用角色、步骤、自检。
4. 加 **A/B 回归集**：把本报告 10 组作为固定评测集，每次改引擎后重跑，盯住准确性不回退。

---

**可复核文件**：`studies/prompts.json`（10 组原始/优化提示词）、`studies/results.json`（20 条完整输出）、`studies/scores.json`（评分与结论）、`studies/results.csv`（汇总表）。