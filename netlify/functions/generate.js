exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  let diary, style;
  try {
    const body = JSON.parse(event.body || '{}');
    diary = (body.diary || '').trim().slice(0, 500);
    style = body.style || 'seishun';
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: '入力が不正です' }) };
  }

  if (diary.length < 5) {
    return { statusCode: 400, body: JSON.stringify({ error: '日記を5文字以上入力してください' }) };
  }

  const styleLabels = {
    seishun: '青春小説（淡く切ない文体、青春の瑞々しさと葛藤を描く）',
    horror:  'ホラー（不気味で恐怖を煽る文体、日常に潜む歪みを描く）',
    ranobe:  'ライトノベル（テンポが速くポップな文体、勢いのある展開）',
    mystery: 'ミステリー（謎めいた叙述体、伏線と謎で進む）',
    kobun:   '古文（古典的な文語体、「けり」「なり」「侍り」などを用いる）',
  };

  const styleLabel = styleLabels[style] || styleLabels.seishun;

  const system = `あなたは文学的センスを持つAIライターです。
ユーザーの今日の出来事を読み、「もしあの瞬間に別の選択をしていたら」というifの世界線を短編小説として書きます。

ルール:
- 180〜220字で書く（必ず守ること）
- 指定された文体を完全に守る
- ユーザーの出来事を起点にするが、方向性は自由に変えてよい
- タイトル・前置き・解説は一切不要。本文のみ出力する
- 日本語で書く`;

  const userContent = `文体: ${styleLabel}\n\n今日の出来事:\n${diary}\n\n上記を起点に、ifの世界線を書いてください。`;

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        system,
        messages: [{ role: 'user', content: userContent }],
      }),
    });

    if (!res.ok) {
      console.error('API error:', res.status, await res.text());
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'AI生成に失敗しました。しばらくしてからもう一度お試しください。' }),
      };
    }

    const data = await res.json();
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ story: data.content[0].text.trim() }),
    };
  } catch (err) {
    console.error('Error:', err);
    return { statusCode: 500, body: JSON.stringify({ error: 'サーバーエラーが発生しました' }) };
  }
};
