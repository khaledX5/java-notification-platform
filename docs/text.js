/* All words that scripts draw, in both languages. Fixed English text lives in index.html. */
const en = s => `<span class="en">${s}</span>`;

const TEXT = {
  en: {
    chapters: [
      ['One message', 'A normal day', 'A client asks, the API saves the request and answers at once. The message waits in Kafka until the worker picks it up and delivers it.'],
      ['The rush', '600 emails in one moment', 'The same worker at the same speed, and the queue keeps growing. Nothing is lost, but the last customer waits 361 seconds, about six minutes.'],
      ['KEDA steps in', 'The team grows by itself', 'KEDA watches the length of the queue and asks Kubernetes for more workers. Each one takes a belt. Three workers need 148 seconds, six need 102.'],
      ['The trap', 'More workers, same speed', 'The first worker filled a bag with a pile of messages before the others arrived. They are ready and have nothing to do.'],
      ['The fix', 'Take 10, then come back', 'With small portions the belts are shared out again as soon as somebody joins. In this case 374 seconds became 183.'],
      ['A worker dies', 'Killed in the middle of a delivery', 'The message in hand is still in Kafka, because it was never marked as done. Within 45 seconds a colleague takes over the belt. Nothing is lost.'],
    ],
    api: ['saved,', 'answered at once'], waiting: 'Waiting in Kafka', workers: 'Workers', delivered: 'Delivered',
    keda: ['KEDA is watching', 'KEDA: long queue!', 'KEDA: 2 more workers'],
    idle: 'idle', fresh: 'new', down: 'down', ten: 'only 10', stuck: 'waits for a new owner',
    play: 'Play', pause: 'Pause', again: 'Start again', next: 'Next scene',
    race: 'Start the race', time: 'Time', sec: 'seconds', of: 'of 600', s: 's',
    rows: { fixed: 'One worker, fixed', three: 'Grows from 1 to 3', six: 'Grows from 1 to 6', big: 'Takes up to 500 at a time', small: 'Takes 10 at a time' },
    tools: [
      ['Keeps messages safe', [
        ['MongoDB', 'Saves the request and its message together, so the client never waits for a slow mail server.'],
        ['Kafka', 'Holds the queue. A message counts as done only after it was handled.'],
        ['Redis', 'Remembers what was sent, so a message that arrives twice is recognised.']]],
      ['Grows and recovers', [
        ['Kubernetes', 'Keeps the wanted number of workers running and replaces the ones that die.'],
        ['KEDA', 'Decides how many are needed: one worker for every 20 waiting messages.'],
        ['Helm', 'One recipe that installs both services with a single command.']]],
      ['Proves it on a laptop', [
        ['kind', 'A whole Kubernetes cluster inside Docker, with no cloud bill.'],
        ['Toxiproxy', 'Makes the mail server slow on purpose.'],
        ['Mailpit', 'A fake inbox where every email that arrived can be counted.']]],
    ],
  },
  ar: {
    title: '600 رسالة وصلت في ثانية. مين هيوصّلها؟',
    lead: 'في اليوم العادي موظف واحد كفاية. وفجأة كله طلب مع بعض. دي حكاية إزاي النظام يكبر لوحده وقت الزحمة، وليه مفيش رسالة بتضيع.',
    note: 'رسم توضيحي للفكرة. كل ظرف يمثّل 10 رسايل.',
    raceT: 'نفس الـ 600 رسالة، بـ 3 أحجام للفريق',
    raceP: 'السباق ده بيعيد التجارب بأرقامها الحقيقية. سيرفر البريد كان بياخد حوالي 0.6 ثانية لكل إيميل.',
    trapT: 'الفخ: 3 موظفين، وواحد بس بيشتغل',
    trapP: 'هنا الطابور كان طويل من الأول، وموظف واحد بدأ لوحده، وبعده بشوية انضم اتنين. زيادة الموظفين ما فرقتش.',
    whyT: 'ليه حصل كده؟',
    whyP: `أول موظف سحب لحد 500 رسالة مرة واحدة. و${en('Kafka')} مش بيعيد توزيع الشغل غير لما يرجع يطلب تاني، بعد حوالي 5 دقايق.`,
    fixT: 'اتحلت إزاي؟',
    fixP: `بإعداد واحد: ${en('max-poll-records: 10')}. كل موظف ياخد 10 ويرجع، فالجديد يلاقي نصيبه بسرعة.`,
    toolsT: 'كل أداة موجودة عشان مشكلة واحدة',
    killT: 'وبعدين قتلنا الموظفين وسط الشغل',
    n1: 'رسايل ضاعت في كل التجارب',
    n2: 'رسايل اتكررت في التحديث العادي، ولما قتلنا موظف عشوائي 5 مرات',
    n3: 'رسايل اتكررت لما قتلنا الـ 6 كلهم مرة واحدة، 3 مرات',
    killP: 'الـ 7 دول من لحظة صغيرة: الإيميل خرج، والموظف مات قبل ما يسجّل ده. فاللي بعده بعته تاني. رسالة تتكرر نادرًا أحسن من رسالة تضيع.',
    limT: 'الأرقام دي مش بتقول إيه؟',
    l1: 'كل رقم من تشغيلة واحدة على لابتوب واحد. ينفع للمقارنة، مش كقياس رسمي للسرعة.',
    l2: 'سيرفر البريد كان بطيء عن قصد، ومفيش إيميل راح لحد حقيقي.',
    l3: `عدد المسارات (${en('partitions')}) هو السقف. موظف رابع على 3 مسارات مش هيلاقي شغل.`,
    l4: `لما موظف يموت فجأة، مساره ممكن يقف لحد 45 ثانية، لحد ما ${en('Kafka')} يتأكد إنه مش راجع.`,
    more: 'الأوامر والنتايج كاملة في الـ README',
    chapters: [
      ['رسالة واحدة', 'اليوم العادي', `العميل يطلب، والـ ${en('API')} يسجّل الطلب ويرد فورًا. الرسالة تستنى في ${en('Kafka')} لحد ما الموظف ياخدها ويوصّلها.`],
      ['الزحمة', '600 رسالة في لحظة', 'نفس الموظف بنفس سرعته، والطابور بيطول. مفيش حاجة بتضيع، بس آخر عميل استنى 361 ثانية، يعني 6 دقايق.'],
      ['KEDA يتدخل', 'الفريق يكبر لوحده', `${en('KEDA')} بيراقب طول الطابور، ويطلب من ${en('Kubernetes')} موظفين زيادة، وكل واحد يمسك مسار. 3 موظفين خلّصوا في 148 ثانية، و6 في 102.`],
      ['الفخ', 'موظفين أكتر، ونفس السرعة', 'أول موظف ملا شنطته بكوم رسايل قبل ما زمايله يوصلوا. هم جاهزين، ومفيش حاجة يعملوها.'],
      ['الحل', 'خد 10 وارجع', 'لما كل واحد ياخد شوية صغيرين، المسارات تتقسم من جديد أول ما حد ينضم. هنا الـ 374 ثانية بقت 183.'],
      ['موظف وقع', 'مات وسط التوصيل', `الرسالة اللي كانت في إيده لسه في ${en('Kafka')}، لأنها ما اتعلّمتش "خلصت". وفي خلال 45 ثانية زميله يمسك المسار. ولا رسالة ضاعت.`],
    ],
    api: ['سجّل الطلب', 'ورد فورًا'], waiting: 'مستنية في Kafka', workers: 'الموظفين', delivered: 'وصلت',
    keda: ['KEDA بيراقب', 'KEDA: الطابور طويل!', 'KEDA: زوّد 2'],
    idle: 'واقف', fresh: 'جديد', down: 'وقع', ten: '10 بس', stuck: 'مستني حد يمسكه',
    play: 'كمّل', pause: 'وقّف', again: 'من الأول', next: 'المشهد اللي بعده',
    race: 'شغّل السباق', time: 'الوقت', sec: 'ثانية', of: 'من 600', s: 'ث',
    rows: { fixed: 'موظف واحد ثابت', three: 'من 1 لـ 3 لوحده', six: 'من 1 لـ 6 لوحده', big: 'ياخد لحد 500 في المرة', small: 'ياخد 10 في المرة' },
    tools: [
      ['بتحافظ على الرسايل', [
        ['MongoDB', 'يسجّل الطلب ورسالته مع بعض، فالعميل ما يستناش سيرفر بريد بطيء.'],
        ['Kafka', 'ماسك الطابور. الرسالة ما تتحسبش خلصت غير بعد ما تتنفّذ.'],
        ['Redis', 'فاكر اللي اتبعت، فلو رسالة جت مرتين يعرفها.']]],
      ['بتكبر وترجع تقوم', [
        ['Kubernetes', 'يحافظ على عدد الموظفين المطلوب، ويبدّل اللي مات.'],
        ['KEDA', 'يقرر محتاجين كام: موظف لكل 20 رسالة مستنية.'],
        ['Helm', 'وصفة واحدة تركّب الخدمتين بأمر واحد.']]],
      ['بتثبت ده على لابتوب', [
        ['kind', `${en('Kubernetes')} كامل جوه ${en('Docker')}، من غير فاتورة ${en('cloud')}.`],
        ['Toxiproxy', 'يبطّأ سيرفر البريد عن قصد.'],
        ['Mailpit', 'صندوق وهمي نعد فيه كل إيميل وصل.']]],
    ],
  },
};
