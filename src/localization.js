// Non-English host locale codes supported for takeover cards and shared chrome.
const COSMIC_HOST_LOCALES = ['zh-CN', 'zh-TW', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
const COSMIC_TAKEOVER_EXACT = {
  'Yes, allow this time': ['是，仅本次允许', '是，僅此次允許', 'はい、今回のみ許可', '예, 이번만 허용', 'Sí, permitir esta vez', 'Oui, autoriser cette fois', 'Ja, diesmal zulassen', 'Evet, bu sefer izin ver'],
  'Yes, allow': ['是，允许', '是，允許', 'はい、許可', '예, 허용', 'Sí, permitir', 'Oui, autoriser', 'Ja, zulassen', 'Evet, izin ver'],
  'Yes, allow this download': ['是，允许此次下载', '是，允許此次下載', 'はい、このダウンロードを許可', '예, 이 다운로드 허용', 'Sí, permitir esta descarga', 'Oui, autoriser ce téléchargement', 'Ja, diesen Download zulassen', 'Evet, bu indirmeye izin ver'],
  'Yes, allow for this task': ['是，本次任务中允许', '是，此次任務中允許', 'はい、このタスクで許可', '예, 이 작업 동안 허용', 'Sí, permitir para esta tarea', 'Oui, autoriser pour cette tâche', 'Ja, für diese Aufgabe zulassen', 'Evet, bu görev için izin ver'],
  'Yes, allow for this conversation': ['是，本次会话中允许', '是，此對話中允許', 'はい、この会話で許可', '예, 이 대화 동안 허용', 'Sí, permitir en esta conversación', 'Oui, autoriser pour cette conversation', 'Ja, für diese Konversation zulassen', 'Evet, bu konuşma için izin ver'],
  'Yes, allow in this conversation': ['是，本次会话中允许', '是，此對話中允許', 'はい、この会話で許可', '예, 이 대화에서 허용', 'Sí, permitir en esta conversación', 'Oui, autoriser dans cette conversation', 'Ja, in dieser Konversation zulassen', 'Evet, bu konuşmada izin ver'],
  'Yes, always allow in this project': ['是，在此项目中始终允许', '是，在此專案中始終允許', 'はい、このプロジェクトで常に許可', '예, 이 프로젝트에서 항상 허용', 'Sí, permitir siempre en este proyecto', 'Oui, toujours autoriser dans ce projet', 'Ja, in diesem Projekt immer zulassen', 'Evet, bu projede her zaman izin ver'],
  'Yes, always allow': ['是，始终允许', '是，始終允許', 'はい、常に許可', '예, 항상 허용', 'Sí, permitir siempre', 'Oui, toujours autoriser', 'Ja, immer zulassen', 'Evet, her zaman izin ver'],
  'Yes, and always allow in this conversation': ['是，且本次会话中始终允许', '是，且此對話中始終允許', 'はい、この会話で常に許可', '예, 이 대화에서 항상 허용', 'Sí, y permitir siempre en esta conversación', 'Oui, et toujours autoriser dans cette conversation', 'Ja, und in dieser Konversation immer zulassen', 'Evet, bu konuşmada her zaman izin ver'],
  'Yes, and always allow': ['是，且始终允许', '是，且始終允許', 'はい、常に許可', '예, 항상 허용', 'Sí, y permitir siempre', 'Oui, et toujours autoriser', 'Ja, und immer zulassen', 'Evet, her zaman izin ver'],
  'Yes, save rule in this conversation': ['是，在本次会话中保存规则', '是，在此對話中儲存規則', 'はい、この会話にルールを保存', '예, 이 대화에 규칙 저장', 'Sí, guardar regla en esta conversación', 'Oui, enregistrer la règle dans cette conversation', 'Ja, Regel in dieser Konversation speichern', 'Evet, kuralı bu konuşmada kaydet'],
  'Yes, save rule globally': ['是，全局保存规则', '是，全域儲存規則', 'はい、ルールをグローバルに保存', '예, 전역 규칙으로 저장', 'Sí, guardar regla globalmente', 'Oui, enregistrer la règle globalement', 'Ja, Regel global speichern', 'Evet, kuralı genel olarak kaydet'],
  "Yes, and always allow '": ['是，且始终允许“', '是，且始終允許「', 'はい、「', "예, '", "Sí, y permitir siempre '", 'Oui, et toujours autoriser « ', 'Ja, und „', "Evet, '"],
  "' in this conversation": ['”（仅本次会话）', '」（僅限此對話）', '」をこの会話で常に許可', "'을(를) 이 대화에서 항상 허용", "' en esta conversación", ' » dans cette conversation', '“ in dieser Konversation immer zulassen', "' için bu konuşmada her zaman izin ver"],
  "Yes, save rule for '": ['是，保存规则“', '是，儲存規則「', 'はい、「', "예, '", "Sí, guardar regla para '", 'Oui, enregistrer la règle pour « ', 'Ja, Regel für „', "Evet, '"],
  "' globally": ['”（全局）', '」（全域）', '」のルールをグローバルに保存', "' 규칙을 전역으로 저장", "' globalmente", ' » globalement', '“ global speichern', "' kuralını genel olarak kaydet"],
  'Yes, allow downloads from': ['是，允许下载来源：', '是，允許下載來源：', 'はい、次からのダウンロードを許可：', '예, 다음 출처의 다운로드 허용:', 'Sí, permitir descargas desde', 'Oui, autoriser les téléchargements depuis', 'Ja, Downloads zulassen von', 'Evet, şu kaynaktan indirmelere izin ver:'],
  'Yes, always allow downloads from': ['是，始终允许下载来源：', '是，始終允許下載來源：', 'はい、次からのダウンロードを常に許可：', '예, 다음 출처의 다운로드 항상 허용:', 'Sí, permitir siempre descargas desde', 'Oui, toujours autoriser les téléchargements depuis', 'Ja, Downloads immer zulassen von', 'Evet, şu kaynaktan indirmelere her zaman izin ver:'],
  'for this run': ['（仅本次运行）', '（僅限本次執行）', '（今回の実行のみ）', '(이번 실행 동안)', 'en esta ejecución', 'pour cette exécution', 'für diesen Lauf', '(bu çalıştırma için)'],
  'in this conversation': ['（仅本次会话）', '（僅限此對話）', '（この会話内）', '(이 대화에서)', 'en esta conversación', 'dans cette conversation', 'in dieser Konversation', '(bu konuşmada)'],
  'No': ['否', '否', 'いいえ', '아니요', 'No', 'Non', 'Nein', 'Hayır'],
  '(tell the agent what to do instead)': ['（告诉代理改为执行什么操作）', '（告訴代理改為執行什麼操作）', '（代わりにエージェントへ指示を入力）', '(에이전트에게 대신 수행할 작업을 알려주세요)', '(indica al agente qué hacer en su lugar)', "(indiquez à l'agent quoi faire à la place)", '(dem Agenten sagen, was stattdessen zu tun ist)', '(aracıya bunun yerine ne yapacağını söyleyin)'],
  'Other (write your answer)': ['其他（输入你的回答）', '其他（輸入你的回答）', 'その他（回答を入力）', '기타 (답변 입력)', 'Otro (escribe tu respuesta)', 'Autre (saisissez votre réponse)', 'Sonstiges (Antwort eingeben)', 'Diğer (cevabınızı yazın)'],
  'Skip': ['跳过', '略過', 'スキップ', '건너뛰기', 'Omitir', 'Ignorer', 'Überspringen', 'Atla'],
  'Skip all': ['全部跳过', '全部略過', 'すべてスキップ', '모두 건너뛰기', 'Omitir todo', 'Tout ignorer', 'Alle überspringen', 'Tümünü atla'],
  'Submit': ['提交', '提交', '送信', '제출', 'Enviar', 'Envoyer', 'Absenden', 'Gönder'],
  'Cancel': ['取消', '取消', 'キャンセル', '취소', 'Cancelar', 'Annuler', 'Abbrechen', 'İptal'],
  'Delete': ['删除', '刪除', '削除', '삭제', 'Eliminar', 'Supprimer', 'Löschen', 'Sil'],
  'Save': ['保存', '儲存', '保存', '저장', 'Guardar', 'Enregistrer', 'Speichern', 'Kaydet'],
  'Confirm': ['确认', '確認', '確認', '확인', 'Confirmar', 'Confirmer', 'Bestätigen', 'Onayla'],
  'Close': ['关闭', '關閉', '閉じる', '닫기', 'Cerrar', 'Fermer', 'Schließen', 'Kapat'],
  'Remove': ['移除', '移除', '削除', '제거', 'Quitar', 'Retirer', 'Entfernen', 'Kaldır'],
  'Move': ['移动', '移動', '移動', '이동', 'Mover', 'Déplacer', 'Verschieben', 'Taşı'],
  'Rename': ['重命名', '重新命名', '名前を変更', '이름 변경', 'Renombrar', 'Renommer', 'Umbenennen', 'Yeniden adlandır'],
  'Clear': ['清除', '清除', '消去', '지우기', 'Borrar', 'Effacer', 'Leeren', 'Temizle'],
  'Undo': ['撤销', '復原', '元に戻す', '실행 취소', 'Deshacer', 'Annuler', 'Rückgängig', 'Geri al'],
  'Continue': ['继续', '繼續', '続行', '계속', 'Continuar', 'Continuer', 'Fortfahren', 'Devam et'],
  'Back': ['返回', '返回', '戻る', '뒤로', 'Atrás', 'Retour', 'Zurück', 'Geri'],
  'Next': ['下一步', '下一步', '次へ', '다음', 'Siguiente', 'Suivant', 'Weiter', 'İleri'],
  'Delete Conversation': ['删除会话', '刪除對話', '会話を削除', '대화 삭제', 'Eliminar conversación', 'Supprimer la conversation', 'Konversation löschen', 'Konuşmayı sil'],
  'Are you sure you want to delete this conversation? This action cannot be undone.': ['确定要删除此会话吗？此操作无法撤销。', '確定要刪除此對話嗎？此操作無法復原。', 'この会話を削除してもよろしいですか？この操作は元に戻せません。', '이 대화를 삭제하시겠습니까? 이 작업은 취소할 수 없습니다.', '¿Seguro que quieres eliminar esta conversación? Esta acción no se puede deshacer.', 'Voulez-vous vraiment supprimer cette conversation ? Cette action est irréversible.', 'Möchtest du diese Konversation wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.', 'Bu konuşmayı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.'],
  'Delete Side Question': ['删除侧问', '刪除側問', 'サイドクエスチョンを削除', '보조 질문 삭제', 'Eliminar pregunta lateral', 'Supprimer la question annexe', 'Nebenfrage löschen', 'Yan soruyu sil'],
  'Are you sure you want to delete this side question? This action cannot be undone.': ['确定要删除此侧问吗？此操作无法撤销。', '確定要刪除此側問嗎？此操作無法復原。', 'このサイドクエスチョンを削除してもよろしいですか？この操作は元に戻せません。', '이 보조 질문을 삭제하시겠습니까? 이 작업은 취소할 수 없습니다.', '¿Seguro que quieres eliminar esta pregunta lateral? Esta acción no se puede deshacer.', 'Voulez-vous vraiment supprimer cette question annexe ? Cette action est irréversible.', 'Möchtest du diese Nebenfrage wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.', 'Bu yan soruyu silmek istediğinize emin misiniz? Bu işlem geri alınamaz.'],
  'Rename Conversation': ['重命名会话', '重新命名對話', '会話の名前を変更', '대화 이름 변경', 'Renombrar conversación', 'Renommer la conversation', 'Konversation umbenennen', 'Konuşmayı yeniden adlandır'],
  'Conversation name': ['会话名称', '對話名稱', '会話名', '대화 이름', 'Nombre de la conversación', 'Nom de la conversation', 'Konversationsname', 'Konuşma adı'],
  'Move Conversation': ['移动会话', '移動對話', '会話を移動', '대화 이동', 'Mover conversación', 'Déplacer la conversation', 'Konversation verschieben', 'Konuşmayı taşı'],
  'Remove from Project': ['从项目中移除', '從專案中移除', 'プロジェクトから削除', '프로젝트에서 제거', 'Quitar del proyecto', 'Retirer du projet', 'Aus Projekt entfernen', 'Projeden kaldır'],
  'Remove from Workspace': ['从工作区中移除', '從工作區中移除', 'ワークスペースから削除', '작업 공간에서 제거', 'Quitar del espacio de trabajo', "Retirer de l'espace de travail", 'Aus Arbeitsbereich entfernen', 'Çalışma alanından kaldır'],
  'Remove this conversation from its project?': ['要将此会话从所属项目中移除吗？', '要將此對話從所屬專案中移除嗎？', 'この会話をプロジェクトから削除しますか？', '이 대화를 프로젝트에서 제거할까요?', '¿Quitar esta conversación de su proyecto?', 'Retirer cette conversation de son projet ?', 'Diese Konversation aus ihrem Projekt entfernen?', 'Bu konuşma projesinden kaldırılsın mı?'],
  'Remove this conversation from its workspace?': ['要将此会话从所属工作区中移除吗？', '要將此對話從所屬工作區中移除嗎？', 'この会話をワークスペースから削除しますか？', '이 대화를 작업 공간에서 제거할까요?', '¿Quitar esta conversación de su espacio de trabajo?', "Retirer cette conversation de son espace de travail ?", 'Diese Konversation aus ihrem Arbeitsbereich entfernen?', 'Bu konuşma çalışma alanından kaldırılsın mı?'],
  'Delete Project': ['删除项目', '刪除專案', 'プロジェクトを削除', '프로젝트 삭제', 'Eliminar proyecto', 'Supprimer le projet', 'Projekt löschen', 'Projeyi sil'],
  'Delete Workspace': ['删除工作区', '刪除工作區', 'ワークスペースを削除', '작업 공간 삭제', 'Eliminar espacio de trabajo', "Supprimer l'espace de travail", 'Arbeitsbereich löschen', 'Çalışma alanını sil'],
  'Delete Task': ['删除任务', '刪除任務', 'タスクを削除', '작업 삭제', 'Eliminar tarea', 'Supprimer la tâche', 'Aufgabe löschen', 'Görevi sil'],
  'Delete Skill': ['删除技能', '刪除技能', 'スキルを削除', '스킬 삭제', 'Eliminar habilidad', 'Supprimer la compétence', 'Skill löschen', 'Beceriyi sil'],
  'Delete MCP Server': ['删除 MCP 服务器', '刪除 MCP 伺服器', 'MCP サーバーを削除', 'MCP 서버 삭제', 'Eliminar servidor MCP', 'Supprimer le serveur MCP', 'MCP-Server löschen', 'MCP sunucusunu sil'],
  'Delete Environment Variable': ['删除环境变量', '刪除環境變數', '環境変数を削除', '환경 변수 삭제', 'Eliminar variable de entorno', "Supprimer la variable d'environnement", 'Umgebungsvariable löschen', 'Ortam değişkenini sil'],
  'Delete Network Secret': ['删除网络密钥', '刪除網路密鑰', 'ネットワークシークレットを削除', '네트워크 시크릿 삭제', 'Eliminar secreto de red', 'Supprimer le secret réseau', 'Netzwerk-Secret löschen', 'Ağ gizli anahtarını sil'],
  'Confirm Undo': ['确认撤销', '確認復原', '元に戻す確認', '실행 취소 확인', 'Confirmar deshacer', "Confirmer l'annulation", 'Rückgängig bestätigen', 'Geri almayı onayla'],
  'Update Available': ['发现新版本', '有可用更新', 'アップデートがあります', '업데이트 가능', 'Actualización disponible', 'Mise à jour disponible', 'Update verfügbar', 'Güncelleme mevcut'],
  'Clear Browsing Data?': ['清除浏览数据？', '清除瀏覽資料？', '閲覧データを消去しますか？', '인터넷 사용 기록을 삭제할까요?', '¿Borrar datos de navegación?', 'Effacer les données de navigation ?', 'Browserdaten löschen?', 'Tarama verileri temizlensin mi?'],
  "Choose what to clear from the built-in browser. It can't be undone.": ['选择要从内置浏览器中清除的内容。此操作无法撤销。', '選擇要從內建瀏覽器中清除的內容。此操作無法復原。', '内蔵ブラウザから消去する項目を選択してください。この操作は元に戻せません。', '내장 브라우저에서 삭제할 항목을 선택하세요. 이 작업은 취소할 수 없습니다.', 'Elige qué borrar del navegador integrado. No se puede deshacer.', 'Choisissez quoi effacer du navigateur intégré. Cette action est irréversible.', 'Wähle aus, was im integrierten Browser gelöscht werden soll. Dies kann nicht rückgängig gemacht werden.', 'Yerleşik tarayıcıdan nelerin temizleneceğini seçin. Bu işlem geri alınamaz.'],
  'Allow the browser agent to download a file?': ['是否允许浏览器代理下载文件？', '是否允許瀏覽器代理下載檔案？', 'ブラウザエージェントによるファイルのダウンロードを許可しますか？', '브라우저 에이전트가 파일을 다운로드하도록 허용할까요?', '¿Permitir que el agente del navegador descargue un archivo?', "Autoriser l'agent navigateur à télécharger un fichier ?", 'Soll der Browser-Agent eine Datei herunterladen dürfen?', 'Tarayıcı aracısının dosya indirmesine izin verilsin mi?'],
  'read access to this path': ['读取此路径', '讀取此路徑', 'このパスへの読み取りアクセス', '이 경로 읽기 권한', 'el acceso de lectura a esta ruta', "l'accès en lecture à ce chemin", 'Lesezugriff auf diesen Pfad', 'bu yola okuma erişimi'],
  'write access to this path': ['写入此路径', '寫入此路徑', 'このパスへの書き込みアクセス', '이 경로 쓰기 권한', 'el acceso de escritura a esta ruta', "l'accès en écriture à ce chemin", 'Schreibzugriff auf diesen Pfad', 'bu yola yazma erişimi'],
  'reading this URL': ['读取此网址', '讀取此網址', 'この URL の読み取り', '이 URL 읽기', 'leer esta URL', 'la lecture de cette URL', 'das Lesen dieser URL', 'bu URL’yi okuma'],
  'executing actions on this URL': ['在此网址上执行操作', '在此網址上執行操作', 'この URL での操作実行', '이 URL에서 작업 실행', 'ejecutar acciones en esta URL', "l'exécution d'actions sur cette URL", 'Aktionen auf dieser URL ausführen', 'bu URL’de işlem yürütme'],
  'browser downloads from this site': ['从此网站下载文件', '從此網站下載檔案', 'このサイトからのダウンロード', '이 사이트의 브라우저 다운로드', 'las descargas del navegador desde este sitio', 'les téléchargements depuis ce site', 'Browser-Downloads von dieser Website', 'bu siteden tarayıcı indirmeleri'],
  'running this command': ['运行此命令', '執行此命令', 'このコマンドの実行', '이 명령 실행', 'ejecutar este comando', "l'exécution de cette commande", 'das Ausführen dieses Befehls', 'bu komutu çalıştırma'],
  'running this command outside the sandbox': ['在沙箱外运行此命令', '在沙箱外執行此命令', 'サンドボックス外でのこのコマンドの実行', '샌드박스 밖에서 이 명령 실행', 'ejecutar este comando fuera del sandbox', "l'exécution de cette commande hors du bac à sable", 'das Ausführen dieses Befehls außerhalb der Sandbox', 'bu komutu korumalı alan dışında çalıştırma'],
  'using this MCP tool': ['使用此 MCP 工具', '使用此 MCP 工具', 'この MCP ツールの使用', '이 MCP 도구 사용', 'usar esta herramienta MCP', "l'utilisation de cet outil MCP", 'die Verwendung dieses MCP-Tools', 'bu MCP aracını kullanma'],
  'a one-time administrator (UAC) elevation': ['一次性管理员权限提升', '一次性管理員權限提升', '一時的な管理者権限の昇格', '일회성 관리자 권한 상승', 'una elevación temporal de administrador (UAC)', 'une élévation administrateur (UAC) ponctuelle', 'eine einmalige Administrator-Erhöhung (UAC)', 'tek seferlik yönetici (UAC) yükseltmesi'],
  'access to this resource': ['访问此资源', '存取此資源', 'このリソースへのアクセス', '이 리소스 접근', 'el acceso a este recurso', "l'accès à cette ressource", 'Zugriff auf diese Ressource', 'bu kaynağa erişim'],
  'Worked': ['已完成', '已完成', '完了', '완료됨', 'Completado', 'Terminé', 'Fertig', 'Tamamlandı'],
  'Working': ['正在处理', '處理中', '処理中', '작업 중', 'Trabajando', 'En cours', 'Arbeitet', 'Çalışıyor'],
  'Working…': ['正在处理…', '處理中…', '処理中…', '작업 중…', 'Trabajando…', 'En cours…', 'Arbeitet…', 'Çalışıyor…'],
  'Thinking': ['正在思考', '思考中', '思考中', '생각 중', 'Pensando', 'Réflexion', 'Denkt nach', 'Düşünüyor'],
  'Thought Process': ['思考过程', '思考過程', '思考プロセス', '사고 과정', 'Proceso de pensamiento', 'Processus de réflexion', 'Denkprozess', 'Düşünce süreci'],
  'Good Response': ['回答有帮助', '回答有幫助', '良い回答', '좋은 응답', 'Buena respuesta', 'Bonne réponse', 'Gute Antwort', 'İyi yanıt'],
  'Bad Response': ['回答不佳', '回答不佳', '改善が必要な回答', '아쉬운 응답', 'Mala respuesta', 'Mauvaise réponse', 'Schlechte Antwort', 'Kötü yanıt'],
  'Copy as Markdown': ['复制为 Markdown', '複製為 Markdown', 'Markdown としてコピー', 'Markdown으로 복사', 'Copiar como Markdown', 'Copier en Markdown', 'Als Markdown kopieren', 'Markdown olarak kopyala'],
  'Fork Conversation': ['分叉会话', '分叉對話', '会話を分岐', '대화 분기', 'Bifurcar conversación', 'Dupliquer la conversation', 'Konversation verzweigen', 'Konuşmayı çatalla'],
  'Reply': ['回复', '回覆', '返信', '답장', 'Responder', 'Répondre', 'Antworten', 'Yanıtla'],
  'Copied': ['已复制', '已複製', 'コピーしました', '복사됨', 'Copiado', 'Copié', 'Kopiert', 'Kopyalandı'],
};
const COSMIC_TAKEOVER_QUOTES = ['”', '」', '」を常に許可', "'을(를) 항상 허용", "'", ' »', '“ immer zulassen', "' için her zaman izin ver"];
const COSMIC_TAKEOVER_PATTERNS = {
  allow: ['是否允许 {0}？', '是否允許 {0}？', '{0} を許可しますか？', '{0}을(를) 허용할까요?', '¿Permitir {0}?', 'Autoriser {0} ?', '{0} zulassen?', '{0} için izin verilsin mi?'],
  saveRule: ['是否保存规则以始终允许 {0}？', '是否儲存規則以始終允許 {0}？', '{0} を常に許可するルールを保存しますか？', '{0}을(를) 항상 허용하는 규칙을 저장할까요?', '¿Guardar regla para permitir siempre {0}?', 'Enregistrer une règle pour toujours autoriser {0} ?', 'Regel speichern, um {0} immer zuzulassen?', '{0} için her zaman izin verme kuralı kaydedilsin mi?'],
  workedDhm: ['用时 {0} 天 {1} 小时 {2} 分钟', '用時 {0} 天 {1} 小時 {2} 分鐘', '{0}日 {1}時間 {2}分作業', '{0}일 {1}시간 {2}분 작업', 'Trabajó durante {0} d {1} h {2} min', 'Traité en {0} j {1} h {2} min', '{0} T {1} Std. {2} Min. gearbeitet', '{0}g {1}sa {2}dk çalıştı'],
  workedHm: ['用时 {0} 小时 {1} 分钟', '用時 {0} 小時 {1} 分鐘', '{0}時間 {1}分作業', '{0}시간 {1}분 작업', 'Trabajó durante {0} h {1} min', 'Traité en {0} h {1} min', '{0} Std. {1} Min. gearbeitet', '{0}sa {1}dk çalıştı'],
  workedH: ['用时 {0} 小时', '用時 {0} 小時', '{0}時間作業', '{0}시간 작업', 'Trabajó durante {0} h', 'Traité en {0} h', '{0} Std. gearbeitet', '{0}sa çalıştı'],
  workedMs: ['用时 {0} 分钟 {1} 秒', '用時 {0} 分鐘 {1} 秒', '{0}分 {1}秒作業', '{0}분 {1}초 작업', 'Trabajó durante {0} min {1} s', 'Traité en {0} min {1} s', '{0} Min. {1} Sek. gearbeitet', '{0}dk {1}sn çalıştı'],
  workedM: ['用时 {0} 分钟', '用時 {0} 分鐘', '{0}分作業', '{0}분 작업', 'Trabajó durante {0} min', 'Traité en {0} min', '{0} Min. gearbeitet', '{0}dk çalıştı'],
  workedS: ['用时 {0} 秒', '用時 {0} 秒', '{0}秒作業', '{0}초 작업', 'Trabajó durante {0} s', 'Traité en {0} s', '{0} Sek. gearbeitet', '{0}sn çalıştı'],
  thoughtS: ['思考了 {0} 秒', '思考了 {0} 秒', '{0}秒思考', '{0}초 동안 생각함', 'Pensó durante {0} s', 'Réfléchi pendant {0} s', '{0} Sek. nachgedacht', '{0}sn düşündü'],
  thinkingS: ['正在思考 {0} 秒', '思考中 {0} 秒', '{0}秒思考中', '{0}초 동안 생각하는 중', 'Pensando durante {0} s', 'Réflexion ({0} s)', 'Denkt seit {0} Sek. nach', '{0}sn düşünüyor'],
  steps: ['{0}/{1} 步', '{0}/{1} 步', '{0}/{1} ステップ', '{0}/{1}단계', '{0}/{1} pasos', '{0}/{1} étapes', '{0}/{1} Schritte', '{0}/{1} adım'],
};

const COSMIC_EXTERNAL_GLOBALS = [
  '__agySidebarDragFixInstalled',
  '__antigravityZhPatchInstalled', '__antigravityZhSetLang', '__antigravityZhPatchObserver',
  '__AGY_I18N_INITIALIZED__', '__AGY_I18N_DATA__', '__AGY_CREATE_ENGINE__', '__AGY_SWARM_I18N__', '__AGY_I18N__',
  '__agyI18n', '__agyTranslateEnhancementText',
  '__antigravity_i18n_runner_active', '__ANTIGRAVITY_I18N_DATA__', '__ANTIGRAVITY_REVERSE_MAP__',
  '__ag_hanhua_engine__',
  '__AGY_ZHCN__', '__AGY_ZHCN_LOOKUP__',
  '__antigravityZh', '__antigravityZhDict',
  '__AG_ZH__',
  '__agyLocalization',
  '__ANTIGRAVITY_CN__', '__ANTIGRAVITY_I18N__', '__AG_I18N__', '__AG_CN_PATCH__', '__AGY_CN__', '__I18N_PATCHED__',
];
const COSMIC_EXTERNAL_ATTRS = ['data-agy-i18n', 'data-ag-cn', 'data-i18n-patched', 'data-translated'];
const COSMIC_EXTERNAL_SELECTOR = '[data-agy-hans-ui], #agy-theme-switcher, #antigravity-quota-widget, [data-model-selector-badge="true"], script[src*="ag_agent_hanhua.js"]';
const COSMIC_CHROME_ZH_ANCHORS = new Set([
  '设置', '設定', '偏好设置', '偏好設定', '新建会话', '新建对话', '新對話', '自动化', '自動化',
  '扩展', '擴充功能', '自定义扩展', '外观', '外觀', '通用', '模型', '快捷键', '快速鍵',
  '插件', '外掛', '项目', '專案', '工作区', '工作區', '终端', '終端機', '搜索', '搜尋',
  '重命名', '重新命名', '归档', '封存',
]);
const COSMIC_ZH_RE = /[\u4e00-\u9fa5]/;
const COSMIC_ALPHA_RE = /[a-zA-Z]/;

function makeCosmicLocalization(lang = 'zh-CN', options = {}) {
  const localeIndex = COSMIC_HOST_LOCALES.indexOf(lang);
  if (localeIndex < 0) return { yielded: false, reason: null, destroy() {} };
  const autoYield = Boolean(options?.autoYield);
  const onYield = typeof options?.onYield === 'function' ? options.onYield : null;
  const isZhCn = lang === 'zh-CN';
  const formatTemplate = (key, ...args) =>
    COSMIC_TAKEOVER_PATTERNS[key][localeIndex].replace(/\{(\d+)\}/g, (_, i) => args[i]);
  const zhExact = isZhCn ? {
    'New Conversation': '新建会话', 'New conversation': '新建会话', 'Automations': '自动化',
    'Customizations': '自定义扩展', 'Extensions': '扩展', 'Projects': '项目', 'Conversations': '会话',
    'Settings': '设置', 'Open settings': '打开设置', 'Search': '搜索', 'Search conversations': '搜索会话',
    'General': '通用', 'Appearance': '外观', 'Notifications': '通知', 'Privacy': '隐私',
    'Account': '账号', 'Models': '模型', 'Skills': '技能', 'Plugins': '插件', 'Keyboard Shortcuts': '键盘快捷键',
    'Theme': '主题', 'Light': '浅色', 'Dark': '深色', 'System': '跟随系统', 'Language': '语言',
    'Manage Plugins': '管理插件', 'Select model': '选择模型', 'Select Model': '选择模型',
    'Select project': '选择项目', 'Select a project': '选择项目', 'Voice mode': '语音模式',
    'Select workspace': '选择工作区', 'Attachment': '附件', 'Add attachment': '添加附件',
    'Send': '发送', 'Stop': '停止', 'Stop generating': '停止生成', 'Close': '关闭',
    'Copy': '复制', 'Copy code': '复制代码', 'Open in editor': '在编辑器中打开',
    'New Project': '新建项目', 'New project': '新建项目', 'Add Project': '添加项目', 'Add project': '添加项目',
    'Describe a task or ask a question': '描述任务或提出问题',
    'Describe a task or ask a question…': '描述任务或提出问题',
    'Describe a task or ask a question...': '描述任务或提出问题',
    'Ask a question or describe a task': '描述任务或提出问题',
    'Ask anything': '描述任务或提出问题', 'Ask anything…': '描述任务或提出问题',
    'Ask anything, @ to mention, / for actions': '描述任务或提出问题',
    'Cancel': '取消', 'Confirm': '确认', 'Save': '保存', 'Apply': '应用', 'Delete': '删除',
    'Rename': '重命名', 'Archive': '归档', 'Pin': '固定', 'Unpin': '取消固定',
    'Open': '打开', 'Back': '返回', 'Next': '下一步', 'Done': '完成',
    'Thought for': '思考了', 'Working': '正在处理', 'Working…': '正在处理…',
    'Open terminal': '打开终端', 'Toggle sidebar': '切换侧边栏',
    'Select permissions': '选择权限', 'Model selector': '模型选择器',
    'Application': '应用', 'Shortcuts': '快捷键', 'Browser': '浏览器',
    'Not in Project': '不在项目中', 'Give Feedback': '提供反馈', 'Project': '项目',
    'Manage project folders and settings.': '管理项目文件夹和设置。',
    'Settings for conversations outside of projects.': '管理项目之外会话的设置。',
    'Folders': '文件夹', 'Add Folder': '添加文件夹', 'Remove resource': '移除资源',
    'Edit project name': '编辑项目名称', 'Copy path': '复制路径', 'Global': '全局',
    'Plugin:': '插件：', 'Mcp Tools': 'MCP 工具', 'Rules': '规则',
    'The breakdown below shows token usage from customizations like rules, skills, and MCP. If a budget is exceeded, large rules are demoted to path pointers and large customizations are excluded automatically.': '下方明细显示规则、技能和 MCP 等自定义项消耗的 Token。超出预算时，较大的规则会改为路径指针，较大的自定义项会自动排除。',
    'Danger Zone': '危险区域', 'Delete project': '删除项目', 'Delete Project': '删除项目',
    'Permanently delete': '永久删除', 'including': '包括',
    'active conversations.': '个活跃会话。', 'active conversation.': '个活跃会话。',
    'Interface Layout': '界面布局', 'Knowledge Work': '知识工作',
    'Simplified interface for research, writing, and everyday tasks.': '用于研究、写作和日常任务的精简界面。',
    'Software Engineering': '软件工程',
    'Full interface for coding, developer tools, and managing agents.': '包含编码、开发者工具和代理管理的完整界面。',
    'Global Permissions': '全局权限',
    'Configure global allowed and denied resource permissions.': '配置全局允许和拒绝访问的资源权限。',
    'Learn more': '了解更多', 'Permission preset': '权限预设',
    'Controls the actions the agent can take.': '控制代理可以执行的操作。',
    'Tool permissions': '工具权限',
    'Modify permissions for file, terminal, and MCP tools.': '修改文件、终端和 MCP 工具的权限。',
    'Tool Permissions': '工具权限', 'File Permissions': '文件权限',
    'File access rules': '文件访问规则',
    'Configure allowed and denied paths for file reads and writes.': '配置文件读写允许和拒绝访问的路径。',
    'File reads': '文件读取',
    'Allow/deny agent read access to specific files or directories.': '允许或拒绝代理读取指定文件或目录。',
    'File writes': '文件写入',
    'Allow/deny agent write access to specific files or directories.': '允许或拒绝代理写入指定文件或目录。',
    'Terminal commands': '终端命令', 'Configure allowed terminal commands.': '配置允许执行的终端命令。',
    'MCP tools': 'MCP 工具', 'Configure external tools via Model Context Protocol.': '通过模型上下文协议配置外部工具。',
    'Plugin permissions': '插件权限', 'Changes plugins can make without asking.': '插件无需询问即可执行的操作。',
    'Network access rules': '网络访问规则',
    'Configure allowed and denied URLs for reading.': '配置允许和拒绝读取的网址。',
    'Network Permissions': '网络权限', 'Read URLs': '读取网址',
    'Allow/deny agent read access to specific URLs or domains.': '允许或拒绝代理读取指定网址或域名。',
    'Input Box': '输入框', 'Queued messages': '排队消息', 'Keyboard shortcuts': '键盘快捷键',
    'Send message': '发送消息',
    'Choose which key sends a message in the chat composer.': '选择在聊天输入框中发送消息的按键。',
    'Configure when follow-up messages are sent.': '配置后续消息的发送时机。',
    'Queue until after the current turn.': '等待当前回合结束后发送。',
    'Interrupt the agent and send immediately.': '中断代理并立即发送。',
    'Press Enter to send, Shift+Enter for a new line.': '按 Enter 发送，按 Shift+Enter 换行。',
    'Press Cmd+Enter to send, Enter for a new line.': '按 Cmd+Enter 发送，按 Enter 换行。',
    'Voice': '语音', 'Voice mode': '语音模式',
    'The voice used in Voice mode. Powered by Gemini Live. Not set': '语音模式使用的音色，由 Gemini Live 提供。未设置',
    'The voice used in Voice mode. Powered by Gemini Live.': '语音模式使用的音色，由 Gemini Live 提供。',
    'Not set': '未设置',
    'Change': '更改', 'Microphone': '麦克风', 'System default': '系统默认',
    'Input device for voice mode and dictation.': '语音模式和听写使用的输入设备。',
    'Volume': '音量', 'How loud Antigravity\'s voice is.': 'Antigravity 语音的音量。',
    'Voice volume': '语音音量',
    'Manage Antigravity app settings.': '管理 Antigravity 应用设置。',
    'Prevent sleep': '防止休眠',
    'Prevent the computer from sleeping while the app is running.': '应用运行时阻止电脑进入睡眠。',
    'Keep in menu bar': '保留在菜单栏',
    'Keep the app accessible from the menu bar and running in the background when all windows are closed.': '关闭所有窗口后，仍可从菜单栏访问应用并在后台运行。',
    'Keep in system tray': '保留在系统托盘',
    'Keep the app accessible from the system tray and running in the background when all windows are closed.': '关闭所有窗口后，仍可从系统托盘访问应用并在后台运行。',
    'Remote Control': '远程控制', 'Enable Remote Control': '启用远程控制',
    'Work with local agents from another device.': '从另一台设备操作本地代理。',
    'Notification settings': '通知设置',
    'To modify notification settings, open your operating system\'s system preferences.': '要修改通知设置，请打开操作系统的系统设置。',
    'To modify notification settings, open your operating system\'s settings.': '要修改通知设置，请打开操作系统的系统设置。',
    'Open System Preferences': '打开系统设置', 'Open System Settings': '打开系统设置', 'Version': '版本', 'App version': '应用版本',
    'Automatic check for updates': '自动检查更新',
    'Automatically prompt you to restart the app when a new update is available. When disabled, you can check for updates manually from the app menu.': '有新版本时自动提示重启应用。关闭后，可从应用菜单手动检查更新。',
    'Advanced Settings': '高级设置',
    'Configure the agent\'s visual theme and display preferences.': '配置代理的视觉主题和显示偏好。',
    'Chat': '聊天', 'Conversation steps': '会话步骤',
    'Choose how much detail is shown during a conversation.': '选择会话中显示的信息详细程度。',
    'Default': '默认', 'Verbose': '详细', 'Contrast': '对比度', 'Strong': '强烈',
    'Font': '字体', 'Font size': '字号', 'Light Theme': '浅色主题', 'Dark Theme': '深色主题',
    'Preset': '预设', 'Default Light': '默认浅色', 'Default Dark': '默认深色',
    'Background': '背景', 'Foreground': '前景', 'Accent': '强调色',
    'Background color picker': '背景颜色选择器', 'Foreground color picker': '前景颜色选择器',
    'Accent color picker': '强调色选择器', 'Code Preview': '代码预览',
    'Chat Layout': '聊天布局', 'Conversation width': '会话宽度',
    'Configure the maximum width of the conversation panel.': '配置会话面板的最大宽度。',
    'Narrow': '窄', 'Wide': '宽', 'Fill': '铺满',
    'Accessibility': '无障碍', 'Screen reader mode': '屏幕阅读器模式',
    'Optimize the interface and terminal output for screen readers.': '为屏幕阅读器优化界面和终端输出。',
    'Keyboard shortcuts for quick navigation and control.': '用于快速导航和控制的键盘快捷键。',
    'Search shortcuts...': '搜索快捷键…', 'Search shortcuts': '搜索快捷键',
    'Reset All to Defaults': '全部恢复默认', 'Reset all shortcuts to defaults': '将所有快捷键恢复为默认设置',
    'No keyboard shortcuts found matching your filter.': '没有符合筛选条件的键盘快捷键。',
    'Navigation': '导航', 'Conversation': '会话', 'Layout Controls': '布局控件',
    'Accept Step': '接受步骤', 'Reject Step': '拒绝步骤',
    'Toggle Model Selector': '切换模型选择器', 'Start Voice Recording': '开始语音录制',
    'Stop Voice Recording': '停止语音录制', 'Toggle Voice Recording': '切换语音录制',
    'Mute Voice Mic': '静音语音麦克风', 'Mute Voice Speaker': '静音语音扬声器',
    'Toggle Terminal': '切换终端', 'Toggle Word Wrap': '切换自动换行',
    'Toggle Project Selector': '切换项目选择器', 'Toggle Environment Selector': '切换环境选择器',
    'Toggle Side Panel': '切换侧边栏', 'Toggle Maximize Side Panel': '切换侧边栏最大化',
    'Toggle Overview Panel': '切换概览面板', 'New Window': '新建窗口',
    'Split Terminal': '拆分终端', 'Split Conversation Vertically': '垂直拆分会话',
    'Split Conversation Horizontally': '水平拆分会话', 'Equalize Split Panes': '均分拆分窗格',
    'New Terminal Tab': '新建终端标签页', 'New Tab': '新建标签页',
    'Reopen Closed Tab': '重新打开已关闭标签页', 'File Picker': '文件选择器',
    'Open File Search': '打开文件搜索', 'Open Command Palette': '打开命令面板',
    'Open Conversation Picker': '打开会话选择器', 'Open Workspace Selector': '打开工作区选择器',
    'Open in Cider': '在 Cider 中打开', 'Add to Chat': '添加到聊天',
    'Quote Selection': '引用所选内容', 'Side Question Selection': '添加侧问选段',
    'Open in Code Search': '在代码搜索中打开', 'Comment on Selection': '对所选内容添加评论',
    'Focus Input': '聚焦输入框', 'Zoom In': '放大', 'Zoom Out': '缩小', 'Reset Zoom': '重置缩放',
    'Find in Pane': '在窗格中查找', 'Go Back': '后退', 'Go Forward': '前进',
    'Close Tab': '关闭标签页', 'Open Settings': '打开设置',
    'Search Conversations': '搜索会话', 'Toggle Sidebar': '切换侧边栏', 'Provide Feedback': '提供反馈',
    'Select Previous Conversation': '选择上一个会话', 'Select Next Conversation': '选择下一个会话',
    'Move Conversation Up': '上移会话', 'Move Conversation Down': '下移会话',
    'Open Keyboard Shortcuts': '打开键盘快捷键', 'Select All': '全选',
    'Enter always submits. This adds a second shortcut.': 'Enter 始终发送消息；此处可额外添加一个快捷键。',
    'Code Search': '代码搜索', 'Terminal: Add to Chat': '终端：添加到聊天',
    'Refresh gcert Credentials': '刷新 gcert 凭据', 'Copy Conversation Markdown': '复制会话 Markdown',
    'Archive This Conversation': '归档此会话', 'Pin This Conversation': '固定此会话',
    'Unpin This Conversation': '取消固定此会话', 'Find in Conversation': '在会话中查找',
    'Jump to Previous Prompt': '跳到上一条提示', 'Jump to Next Prompt': '跳到下一条提示',
    'Mark All as Read': '全部标为已读', 'Mark This Conversation as Read': '将此会话标为已读',
    'Mark This Conversation as Unread': '将此会话标为未读', 'Rename This Conversation': '重命名此会话',
    'Move to New Group': '移至新分组', 'Remove from Group': '从分组中移除',
    'Open Trajectory Debug View': '打开轨迹调试视图', 'Copy Conversation ID': '复制会话 ID',
    'Copy Trajectory ID': '复制轨迹 ID', 'Download Diagnostics': '下载诊断信息',
    'Toggle Between Light/Dark Themes': '切换浅色/深色主题',
    'Connect to SSH Host…': '连接到 SSH 主机…', 'Stop SSH Server…': '停止 SSH 服务器…',
    'Switch to This Computer': '切换到此电脑', 'Previous Side Panel Tab': '上一个侧边栏标签页',
    'Next Side Panel Tab': '下一个侧边栏标签页', 'Collapse All Folders': '折叠所有文件夹',
    'Expand All Folders': '展开所有文件夹', 'Cancel Generation': '取消生成',
    'Submit Prompt (Alternate to Enter)': '提交提示（Enter 之外的备用按键）',
    'Manage your notification preferences.': '管理你的通知偏好。',
    'Enable notifications for agent': '启用代理通知',
    'Show system notifications when your action is needed or the agent finishes.': '需要你操作或代理完成任务时显示系统通知。',
    'Sound': '声音', 'Enable sounds for agent': '启用代理声音',
    'Play a sound when your action is needed or the agent finishes.': '需要你操作或代理完成任务时播放声音。',
    'Set the volume of agent sounds.': '设置代理声音的音量。', 'Chime volume': '提示音音量',
    'Models & Usage': '模型与用量', 'Refresh quota and credits data': '刷新配额与额度数据',
    'Manage your model quota and credits.': '管理模型配额和额度。', 'Plan': '套餐',
    'Your plan:': '当前套餐：', 'Upgrade': '升级',
    'Antigravity Starter Quota': 'Antigravity 入门套餐配额',
    'Free users and Google AI Plus users receive the minimum base limits on Antigravity. You can upgrade to Google AI Pro or above to receive higher rate limits.': '免费用户和 Google AI Plus 用户使用 Antigravity 的最低基础限额。升级到 Google AI Pro 或更高套餐可获得更高的速率限制。',
    'Gemini Models': 'Gemini 模型', 'Claude and GPT models': 'Claude 与 GPT 模型',
    'Model Quota': '模型配额', 'Model Credits': '模型额度',
    'No quota information available.': '暂无可用的配额信息。',
    'Enable AI credit overages': '启用 AI 额度超额使用',
    'Available AI credits:': '可用 AI 额度：', 'See Activity': '查看活动',
    'Get More AI Credits': '获取更多 AI 额度',
    'Configure built-in browser, link opening, and browser subagent preferences.': '配置内置浏览器、链接打开方式和浏览器子代理偏好。',
    'Built-in Browser': '内置浏览器', 'Browser Subagent': '浏览器子代理',
    'External Browser': '外部浏览器', 'Open links in': '链接打开方式',
    'Choose where links open by default when clicked.': '选择点击链接时默认的打开位置。',
    'Download location': '下载位置',
    'Folder where files downloaded in the built-in browser are saved.': '内置浏览器下载的文件保存到该文件夹。',
    'Reset': '重置', 'Change…': '更改…', 'Browsing history': '浏览历史',
    'Clear visited URLs and autocomplete suggestions from the built-in browser.': '清除内置浏览器中访问过的网址和自动补全建议。',
    'Clear': '清除', 'Browser actuation rules': '浏览器操作规则',
    'Configure allowed and denied URLs for the browser subagent. It runs in the built-in browser, so no separate browser install is needed.': '配置浏览器子代理允许和拒绝访问的网址。它运行在内置浏览器中，无需单独安装浏览器。',
    'Browser Actuation Permissions': '浏览器操作权限', 'Execute URLs': '执行网址',
    'Allow/deny agent browser actuation access to specific URLs.': '允许或拒绝代理在浏览器中访问指定网址。',
    'Download files': '下载文件',
    'Allow/deny agent browser file downloads from specific sites.': '允许或拒绝代理从指定网站下载文件。',
    'Organization Allowed Domains (Read-Only)': '组织允许的域名（只读）',
    'These allowed domain rules are set by your organization\'s administrator and cannot be removed.': '这些允许域名规则由组织管理员设置，无法移除。',
    'Allowed Domains': '允许的域名', 'Enter target...': '输入目标…',
    'Browsing data': '浏览数据', 'Manage': '管理', 'Cookies by Site': '按网站管理 Cookie',
    'Clear Browsing Data?': '清除浏览数据？',
    'Choose what to clear from the built-in browser. It can\'t be undone.': '选择要从内置浏览器中清除的内容。此操作无法撤销。',
    'Cookies and other site data': 'Cookie 和其他网站数据',
    'Edit': '编辑', 'Add': '添加', 'Remove': '移除', 'Allow': '允许', 'Ask': '询问', 'Deny': '拒绝',
    'Auto': '自动', 'Configure agent execution, queued message delivery, and permissions.': '配置代理执行、消息排队发送和权限。',
    'Orchestrator Settings': '编排器设置',
    'Choose the models Orchestrator uses. A larger, smarter orchestrator model with a faster, cheaper executor gives high quality for fewer tokens.': '选择编排器使用的模型。用更强、更聪明的编排模型搭配更快、更轻量的执行模型，能以更少的 Token 获得高质量结果。',
    'Model selection': '模型选择', 'Orchestrator model selection': '编排器模型选择', 'Custom': '自定义',
    'Default uses server-managed routing and Orchestrator quota. Custom pins specific models for orchestration and execution.': '默认模式使用服务端托管路由和编排器配额；自定义模式可为编排和执行分别指定模型。',
    'Orchestrator Model': '编排模型',
    'Plans the work, makes design decisions, and reviews the result. Pick a top-tier model. You can also pick one per conversation from the Orchestrator row in the model menu.': '负责规划工作、做出设计决策并审查结果。建议选择旗舰模型，也可在模型菜单的编排器选项中按会话单独指定。',
    'Executor Model': '执行模型',
    'Carries out the plan: searches, edits, builds, and tests. Pick a faster, cheaper model.': '负责执行计划，包括搜索、编辑、构建和测试。建议选择更快、更轻量的模型。',
    'When toggled on, Antigravity will use your AI credits to fulfill model requests once you\'re out of model quota. Antigravity will always use your model quota first before using AI credits.': '开启后，模型配额用尽时 Antigravity 将使用你的 AI 额度处理模型请求。Antigravity 始终会优先使用模型配额。',
    'For Antigravity Business consumption options, see': 'Antigravity 企业版用量选项请参阅',
    'documentation': '文档',
    'Queue': '排队', 'Send Immediately': '立即发送',
    'Press Ctrl+Enter to send, Enter for a new line.': '按 Ctrl+Enter 发送，按 Enter 换行。',
    'Terminal placement': '终端位置', 'Choose where terminal sessions appear.': '选择终端会话显示的位置。',
    'Side Panel': '侧边栏', 'Bottom Panel': '底部面板',
    'Markdown artifact width': 'Markdown 产出物宽度', 'Configure the default width of markdown artifacts.': '配置 Markdown 产出物的默认宽度。',
    'Custom context menus': '自定义右键菜单', 'Replace the default browser right-click menu with quick actions.': '用快捷操作替代浏览器默认的右键菜单。',
    'Command setup script': '命令初始化脚本', 'A shell setup script run before every command the agent executes.': '代理每次执行命令前运行的 Shell 初始化脚本。',
    'Enable terminal sandbox': '启用终端沙箱', 'Run terminal commands with sandbox restrictions.': '在沙箱限制下运行终端命令。',
    'This Conversation': '当前会话', 'Workspace Settings': '工作区设置', 'Project Settings': '项目设置',
    'Request Review': '请求确认', 'Turbo': '极速', 'From settings': '来自设置',
    'Use Global Settings': '使用全局设置', 'Workspace setting': '工作区设置', 'Project setting': '项目设置',
    'Your This Computer setting': '本机设置',
    'Every command requires approval.': '每条命令都需要批准。',
    'Run commands in sandbox; ask before sensitive operations.': '在沙箱中运行命令；敏感操作前先询问。',
    'Ask before sensitive operations.': '敏感操作前先询问。',
    'Automatically decide if commands run.': '自动决定是否运行命令。',
    'Run all commands without restrictions.': '无限制运行所有命令。',
    'Only this conversation uses this preset.': '仅当前会话使用此预设。',
    'This workspace overrides your global permission settings.': '此工作区覆盖了全局权限设置。',
    'This project overrides your global permission settings.': '此项目覆盖了全局权限设置。',
    'Model': '模型', 'Best of N Models': '多模型并发（Best of N）', 'Thinking effort': '推理强度',
    'Controls how much time and quota the model spends reasoning before responding. Higher effort improves accuracy on hard problems, at the cost of slower responses and higher quota use.': '控制模型在回复前投入的推理时间和配额。强度越高，复杂问题准确度越高，但响应更慢且配额消耗更多。',
    'Not available on your plan': '当前套餐暂不可用', 'No models available': '暂无可用模型',
    'Loading models...': '正在加载模型…', 'Refresh': '刷新', 'View Usage': '查看用量',
    'Default (Gemini Pro)': '默认（Gemini Pro）', 'The Orchestrator\'s own planner': '编排器自带规划模型',
    'Offloads routine steps to a faster executor. Same quality, fewer tokens used.': '将常规步骤交给更快的执行模型，保持质量的同时减少 Token 消耗。',
    'Worked': '已完成', 'Thinking': '正在思考', 'Thought Process': '思考过程',
    'Good Response': '回答有帮助', 'Good response': '回答有帮助',
    'Bad Response': '回答不佳', 'Bad response': '回答不佳',
    'Fork Conversation': '分叉会话', 'Copy as Markdown': '复制为 Markdown',
    'Fork': '分叉', 'Split': '拆分', 'Unarchive': '取消归档', 'Restore': '恢复',
    'Pin Conversation': '固定会话', 'Unpin Conversation': '取消固定会话',
    'Pin Entire Project': '固定整个项目', 'Unpin Entire Project': '取消固定整个项目',
    'Pin Entire Workspace': '固定整个工作区', 'Unpin Entire Workspace': '取消固定整个工作区',
    'Pin Project': '固定项目', 'Unpin Project': '取消固定项目',
    'Mark Unread': '标为未读', 'Mark Read': '标为已读',
    'Mark as Unread': '标为未读', 'Mark as Read': '标为已读',
    'Move to Project': '移至项目', 'Add to Project': '添加到项目', 'Move to Group': '移至分组', 'New Group': '新建分组',
    'Show Less': '收起', 'Show less': '收起',
    'Show More': '展开更多', 'Show more': '展开更多',
    'Show All': '显示全部', 'Show all': '显示全部',
    'Archived': '已归档', 'Archived Conversations': '已归档会话',
    'Copy Markdown': '复制 Markdown', 'As Markdown': '为 Markdown', 'Conversation Markdown': '会话 Markdown',
    'Conversation ID': '会话 ID', 'Trajectory ID': '轨迹 ID',
    'Copy Link': '复制链接', 'Copy URL': '复制链接', 'Copy Deep Link': '复制深层链接',
    'Link': '链接', 'Deep Link': '深层链接', 'Copy Title': '复制标题', 'Title': '标题',
    'Copy Path': '复制路径', 'Path': '路径',
    'Transcript Path': '对话记录路径', 'Copy Transcript Path': '复制对话记录路径',
    'Copy JSON': '复制 JSON', 'Copy as JSON': '复制为 JSON',
    'Copy Prompt': '复制提示词', 'Copy Last Response': '复制最后一条回复', 'Last Response': '最后一条回复',
    'Fork Here': '在此处分叉', 'Fork from Here': '从此处分叉', 'Fork from Latest': '从最新位置分叉',
    'Fork in Current Workspace': '在当前工作区分叉', 'Current Workspace': '当前工作区', 'Same Workspace': '同一工作区',
    'Fork in New Worktree': '在新工作树中分叉', 'Fork with New Worktree': '使用新工作树分叉',
    'Fork with Worktree': '使用工作树分叉', 'New Worktree': '新建工作树', 'In New Worktree': '在新工作树中',
    'Fork in New Branch': '在新分支中分叉', 'New Branch': '新建分支',
    'Fork to New Window': '分叉到新窗口', 'Fork in New Window': '在新窗口中分叉', 'In New Window': '在新窗口中',
    'Fork to New Tab': '分叉到新标签页', 'Fork in New Tab': '在新标签页中分叉', 'In New Tab': '在新标签页中',
    'Fork to Split': '分叉到拆分视图', 'Fork in Split': '在拆分视图中分叉', 'In Split': '在拆分视图中',
    'In Current Tab': '在当前标签页中', 'Current Tab': '当前标签页', 'Current Window': '当前窗口',
    'Split Right': '向右拆分', 'Split Left': '向左拆分', 'Split Up': '向上拆分', 'Split Down': '向下拆分',
    'Split to Right': '拆分到右侧', 'Split to Left': '拆分到左侧', 'Split to Bottom': '拆分到底部', 'Split to Top': '拆分到顶部',
    'Split Vertically': '垂直拆分', 'Split Horizontally': '水平拆分',
    'Vertically': '垂直', 'Horizontally': '水平', 'Vertical': '垂直', 'Horizontal': '水平',
    'Right': '右侧', 'Left': '左侧', 'Up': '上方', 'Down': '下方',
    'Open in Split': '在拆分视图中打开', 'Open to the Side': '在侧边打开',
    'Open in New Window': '在新窗口中打开', 'Open in New Tab': '在新标签页中打开',
    'Reply': '回复', 'Copied': '已复制',
    'The conversation was compacted while generating this response.': '生成此回复时已压缩会话上下文。',
    'The conversation was compacted to fit within the context window.': '会话已压缩以适配上下文窗口。',
    'AI Credits Used to Generate Response': '本次回复消耗了 AI 额度',
  } : {};
  const exact = new Map(Object.entries(zhExact));
  for (const [key, row] of Object.entries(COSMIC_TAKEOVER_EXACT)) exact.set(key, row[localeIndex]);
  const closingQuote = COSMIC_TAKEOVER_QUOTES[localeIndex];
  const fixedNames = isZhCn ? new Map([
    ['new-conversation-button', '新建会话'], ['automations-button', '自动化'],
    ['customizations-button', '自定义扩展'], ['settings-button', '设置'],
  ]) : new Map();
  const regions = [
    '[data-testid="sidebar-split"] > :first-child', '[data-main-content-header]',
    '[data-testid="input-box-bottom-toolbar"]', '[data-testid="agent-input-box"]',
    '.settings-modal-container', '[data-testid="settings-dialog"]', '[data-testid="app-settings"]',
    '[role="dialog"]', '[role="alertdialog"]',
    '[role="menu"]', '[role="listbox"]', '[role="tooltip"]',
    '[role="menuitem"]', '[role="menuitemcheckbox"]', '[role="menuitemradio"]',
    '[data-slot*="menu"]', '[data-slot="popover-content"]',
    '[data-testid="worked-for-collapsible"]', '[data-testid="thinking-collapsible-trigger"]',
    '[data-testid="interaction-takeover-card"]', '.agy-takeover-card',
  ].join(',');
  const excluded = [
    '[data-cosmic-owned]', '.cosmic-dashboard', '[data-ag-owned]', '[translate="no"]',
    '[data-testid="conversation-row-sidebar"]', '.agy-sidebar-row', '[data-testid="project-header"]', '[data-testid="suggested-actions-section"]',
    '[data-testid="user-message-content"]', '[data-testid="planner-response-text"]', '[data-testid="progress-update-response-text"]',
    '[contenteditable="true"]', 'pre', 'code', 'script', 'style', 'textarea',
  ].join(',');
  const fixed = [...fixedNames.keys()].map(id => '[data-testid="' + id + '"]').join(',');
  const brand = '[data-testid="home-greeting"] .home-greeting-title';
  const editableField = ':is([contenteditable],p,span)[data-placeholder]';
  const editor = '[data-testid="agent-input-box"] ' + editableField;
  const writeIn = 'textarea[data-testid="ask-question-writein"]';
  const special = [fixed, brand, editor, writeIn].filter(Boolean).join(',');
  const tracked = regions + ',' + special;
  const attrs = ['aria-label', 'title', 'placeholder', 'data-placeholder'];
  const html = document.documentElement;
  const text = new Map();
  const attributes = new Map();
  const branches = new Set();
  const changed = new Set();
  const delayedExternalNodes = new Set();
  const conflicts = [];
  const externalOverrides = new Set();
  const bootAt = Date.now();
  let pruneDetached = false;
  let timer = 0;
  let recheckTimer = 0;
  let yielded = false;
  let yieldReason = null;
  let destroyed = false;

  function detectExternalPlugin() {
    try {
      const prismStatus = globalThis.__agPrismHostI18n?.getStatus?.();
      if (prismStatus?.active && prismStatus.mode !== 'off') return 'external-global:__agPrismHostI18n';
    } catch {}
    if (html.getAttribute?.('data-ag-prism-host-i18n') === 'active') return 'external-dom:prism';
    for (const key of COSMIC_EXTERNAL_GLOBALS) {
      try { if (globalThis[key]) return 'external-global:' + key; } catch {}
    }
    const body = document.body;
    if (html.classList?.contains?.('agy-theme-active') || html.classList?.contains?.('agy-theme-active-v2')) {
      return 'external-dom:agy-theme-active';
    }
    for (const attr of COSMIC_EXTERNAL_ATTRS) {
      if (html.hasAttribute?.(attr) || body?.hasAttribute?.(attr)) return 'external-attr:' + attr;
    }
    try {
      if (document.querySelector?.(COSMIC_EXTERNAL_SELECTOR)) return 'external-dom:selector';
    } catch {}
    return '';
  }

  function detectLocalizedChrome() {
    const scopes = document.querySelectorAll?.(regions);
    if (!scopes || !scopes.length) return '';
    const seen = new Set();
    let anchorHits = 0;
    let visited = 0;
    const sampleText = node => {
      if (text.get(node)?.to === node.nodeValue) return;
      const words = String(node.nodeValue || '').replace(/\s+/g, ' ').trim();
      if (!words || words.length > 60 || seen.has(words)) return;
      if (!COSMIC_ZH_RE.test(words) && !COSMIC_ALPHA_RE.test(words)) return;
      seen.add(words);
      if (COSMIC_CHROME_ZH_ANCHORS.has(words)) anchorHits++;
    };
    for (const scope of scopes) {
      if (seen.size >= 48 || visited >= 1200) break;
      if (scope.closest?.(excluded)) continue;
      if (typeof document.createTreeWalker === 'function') {
        const tree = document.createTreeWalker(scope, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (node.nodeType === 1 && node.matches?.(excluded)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          },
        });
        for (let node = tree.nextNode(); node && seen.size < 48 && visited < 1200; node = tree.nextNode()) {
          visited++;
          if (node.nodeType === 3) sampleText(node);
        }
      } else {
        const stack = [scope];
        while (stack.length && seen.size < 48 && visited < 1200) {
          const cur = stack.pop();
          visited++;
          if (cur.nodeType === 3) sampleText(cur);
          else if (cur.nodeType === 1 && !cur.matches?.(excluded)) {
            for (const child of cur.childNodes || []) stack.push(child);
          }
        }
      }
    }
    if (anchorHits >= 2) return 'external-chrome-zh';
    return '';
  }

  if (autoYield) {
    const initialHit = detectExternalPlugin() || detectLocalizedChrome();
    if (initialHit) return { yielded: true, reason: initialHit, destroy() {} };
  }

  const languageBefore = html.getAttribute('lang');
  html.setAttribute('lang', lang);
  html.setAttribute('data-cosmic-lang-owned', '');

  function translate(value) {
    const direct = exact.get(value);
    if (direct) return direct;
    let match = value.match(/^Save rule to always allow (.+)\?$/);
    if (match) return formatTemplate('saveRule', exact.get(match[1]) || match[1]);
    match = value.match(/^Allow (.+)\?$/);
    if (match) return formatTemplate('allow', exact.get(match[1]) || match[1]);
    match = value.match(/^Worked for (\d+)d (\d+)h (\d+)m$/);
    if (match) return formatTemplate('workedDhm', match[1], match[2], match[3]);
    match = value.match(/^Worked for (\d+)h (\d+)m$/);
    if (match) return formatTemplate('workedHm', match[1], match[2]);
    match = value.match(/^Worked for (\d+)h$/);
    if (match) return formatTemplate('workedH', match[1]);
    match = value.match(/^Worked for (\d+)m (\d+)s$/);
    if (match) return formatTemplate('workedMs', match[1], match[2]);
    match = value.match(/^Worked for (\d+)m$/);
    if (match) return formatTemplate('workedM', match[1]);
    match = value.match(/^Worked for (\d+)s$/);
    if (match) return formatTemplate('workedS', match[1]);
    match = value.match(/^Thought for (\d+)s$/);
    if (match) return formatTemplate('thoughtS', match[1]);
    match = value.match(/^Thinking for (\d+)s$/);
    if (match) return formatTemplate('thinkingS', match[1]);
    if (!isZhCn) return '';
    match = value.match(/^Remove shortcut (.+) for (.+)$/);
    if (match) return '移除“' + (exact.get(match[2]) || match[2]) + '”的快捷键 ' + match[1];
    match = value.match(/^Add shortcut for (.+)$/);
    if (match) return '为“' + (exact.get(match[1]) || match[1]) + '”添加快捷键';
    match = value.match(/^Shortcut (.+) for (.+)$/);
    if (match) return '“' + (exact.get(match[2]) || match[2]) + '”的快捷键 ' + match[1];
    match = value.match(/^Toggle (.+)$/);
    if (match && exact.has(match[1])) return '切换' + exact.get(match[1]);
    match = value.match(/^Select Sidebar Item (\d+)$/);
    if (match) return '选择侧边栏项目 ' + match[1];
    match = value.match(/^Show (\d+) breakdowns?$/);
    if (match) return '展开 ' + match[1] + ' 项明细';
    match = value.match(/^Show (\d+) [Mm]ore$/);
    if (match) return '展开另外 ' + match[1] + ' 项';
    match = value.match(/^Show [Aa]ll \((\d+)\)$/);
    if (match) return '显示全部（' + match[1] + '）';
    match = value.match(/^Permanently delete (.+) including (\d+) active conversations?\.$/);
    if (match) return '永久删除 ' + match[1] + '，包括 ' + match[2] + ' 个活跃会话。';
    match = value.match(/^(\d+) active conversations?\.$/);
    if (match) return match[1] + ' 个活跃会话。';
    match = value.match(/^Font size (.+)$/);
    if (match) return '字号 ' + match[1];
    match = value.match(/^Microphone (.+)$/);
    if (match) return '麦克风 ' + (exact.get(match[1]) || match[1]);
    match = value.match(/^Permission preset (.+)$/);
    if (match) return '权限预设 ' + (exact.get(match[1]) || match[1]);
    match = value.match(/^Agent permissions preset selector, current: (.+)$/);
    if (match) return '代理权限预设选择器，当前：' + (exact.get(match[1]) || match[1]);
    match = value.match(/^Agent permissions preset: ([^,]+), (.+)$/);
    if (match) return '代理权限预设：' + (exact.get(match[1]) || match[1]) + '，' + (exact.get(match[2]) || match[2]);
    match = value.match(/^Your (.+) setting$/);
    if (match) return (exact.get(match[1]) || match[1]) + ' 设置';
    match = value.match(/^(.+) setting$/);
    if (match) return (exact.get(match[1]) || match[1]) + ' 设置';
    match = value.match(/^(.+) needs? the terminal sandbox, which isn't available on this host\.$/);
    if (match) return match[1] + ' 需要终端沙箱，但当前主机不支持。';
    match = value.match(/^Preset (.+)$/);
    if (match) return '预设 ' + (exact.get(match[1]) || match[1]);
    match = value.match(/^Your plan: (.+)$/);
    if (match) return '当前套餐：' + match[1];
    match = value.match(/^Available AI credits: (.+)$/);
    if (match) return '可用 AI 额度：' + match[1];
    if (value === 'Weekly Limit Remaining') return '周额度剩余';
    if (value === 'Five Hour Limit Remaining') return '5 小时额度剩余';
    match = value.match(/^You have used some of your weekly limit, it will fully refresh in (\d+) days?,? ?(\d+)? hours?\.$/);
    if (match) return '本周额度已使用一部分，将在' + match[1] + '天' + (match[2] ? match[2] + '小时' : '') + '后完全恢复。';
    if (value.startsWith('Weekly Limit Remaining ')) {
      return value.replace(/^Weekly Limit Remaining /, '周额度剩余 ')
        .replace(/You have used some of your weekly limit, it will fully refresh in (\d+) days?,? ?(\d+)? hours?\./, (_, days, hours) =>
          '本周额度已使用一部分，将在' + days + '天' + (hours ? hours + '小时' : '') + '后完全恢复。');
    }
    if (value.startsWith('Five Hour Limit Remaining ')) {
      return value.replace(/^Five Hour Limit Remaining /, '5 小时额度剩余 ');
    }
    return '';
  }

  function replaceAttribute(node, attr, next) {
    const current = node.getAttribute(attr);
    if (current === next) return;
    let changes = attributes.get(node);
    if (!changes) { changes = new Map(); attributes.set(node, changes); }
    changes.set(attr, { from: current, to: next });
    node.setAttribute(attr, next);
  }

  function localize(node, inRegion) {
    if (node.nodeType === 3) {
      const current = node.nodeValue;
      if (!inRegion || text.get(node)?.to === current) return;
      const words = current.trim();
      if (!words) return;
      let next = translate(words);
      if (!next && words === "'"
        && node.parentElement?.closest('[data-testid="ask-question-option-text"], [data-testid="ask-question-option-hover-card"]')) {
        next = closingQuote;
      }
      if (!next && node.parentElement?.closest('[data-testid="worked-for-collapsible"]')) {
        const stepMatch = words.match(/^(\d+)\s*\/\s*(\d+) steps?$/);
        if (stepMatch) next = formatTemplate('steps', stepMatch[1], stepMatch[2]);
      }
      if (!next || next === words) return;
      const translated = current.replace(words, next);
      text.set(node, { from: current, to: translated });
      node.nodeValue = translated;
      return;
    }
    if (node.matches(editor)) {
      const next = exact.get(node.getAttribute('data-placeholder'));
      if (next) replaceAttribute(node, 'data-placeholder', next);
    }
    if (node.matches(writeIn)) {
      const next = exact.get(node.getAttribute('placeholder'));
      if (next) replaceAttribute(node, 'placeholder', next);
      return;
    }
    if (node.closest(excluded)) return;
    const label = fixedNames.get(node.getAttribute('data-testid'));
    const currentLabel = node.getAttribute('aria-label');
    if (label && (!currentLabel || exact.has(currentLabel))) replaceAttribute(node, 'aria-label', label);
    if (node.matches(brand)) replaceAttribute(node, 'aria-label', 'Antigravity');
    if (!inRegion) return;
    for (const key of attrs) {
      const current = node.getAttribute(key);
      if (!current || attributes.get(node)?.get(key)?.to === current) continue;
      const next = translate(current.trim());
      if (next) replaceAttribute(node, key, next);
    }
  }

  function walk(scope) {
    localize(scope, true);
    const tree = document.createTreeWalker(scope, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType !== 1 || !node.matches(excluded)) return NodeFilter.FILTER_ACCEPT;
        if (node.matches(writeIn)) localize(node, false);
        if (node.matches('[contenteditable="true"]')) {
          for (const field of node.querySelectorAll(editor)) localize(field, false);
          if (node.matches(editor)) localize(node, false);
        }
        return NodeFilter.FILTER_REJECT;
      },
    });
    for (let node = tree.nextNode(); node; node = tree.nextNode()) localize(node, true);
  }

  function scan(node) {
    const element = node.nodeType === 1 ? node : node.parentElement;
    if (!element) return;
    if (element.closest(excluded)) {
      if (node.nodeType === 1 && node.matches(writeIn)) localize(node, false);
      if (node.nodeType === 1 && element.closest('[contenteditable="true"]')) {
        if (node.matches(editor)) localize(node, false);
        for (const field of node.querySelectorAll(editor)) localize(field, false);
      }
      return;
    }
    if (node.nodeType === 3) {
      localize(node, Boolean(element.closest(regions)));
    } else if (element.closest(regions)) {
      walk(element);
    } else {
      if (element.matches(special)) localize(element, false);
      for (const scope of element.querySelectorAll(tracked)) {
        if (scope.parentElement?.closest(regions) || scope.closest(excluded)) continue;
        if (scope.matches(regions)) walk(scope);
        else localize(scope, false);
      }
    }
  }

  function restore(node) {
    const entry = text.get(node);
    if (entry && node.nodeValue === entry.to) node.nodeValue = entry.from;
    for (const [attr, item] of attributes.get(node) || []) {
      if (node.getAttribute(attr) !== item.to) continue;
      if (item.from === null) node.removeAttribute(attr);
      else node.setAttribute(attr, item.from);
    }
    text.delete(node);
    attributes.delete(node);
  }

  function run() {
    timer = 0;
    if (yielded || destroyed) return;
    if (pruneDetached) {
      for (const node of text.keys()) if (!node.isConnected) restore(node);
      for (const node of attributes.keys()) if (!node.isConnected) restore(node);
      pruneDetached = false;
    }
    for (const node of branches) if (node.isConnected) scan(node);
    branches.clear();
    for (const node of changed) {
      if (!node.isConnected) continue;
      if (node.nodeType === 3) scan(node);
      else localize(node, Boolean(node.closest(regions)));
    }
    changed.clear();
  }

  function schedule() {
    if (!timer && !yielded && !destroyed) timer = setTimeout(() => { try { run(); } catch {} }, 45);
  }

  function teardown() {
    clearTimeout(timer);
    clearTimeout(recheckTimer);
    timer = 0;
    recheckTimer = 0;
    watched.disconnect();
    if (html.getAttribute('lang') === lang) {
      if (languageBefore === null) html.removeAttribute('lang');
      else html.setAttribute('lang', languageBefore);
    }
    html.removeAttribute?.('data-cosmic-lang-owned');
    for (const node of [...text.keys()]) restore(node);
    for (const node of [...attributes.keys()]) restore(node);
    branches.clear();
    changed.clear();
  }

  function yieldAndRollback(reason) {
    if (yielded || destroyed) return;
    yielded = true;
    yieldReason = reason;
    teardown();
    onYield?.(reason);
  }

  function inspectDelayedExternal(node) {
    if (!autoYield || yielded || Date.now() - bootAt > 1200 || !node) return false;
    const checkText = tNode => {
      const parent = tNode.parentElement;
      if (!parent || parent.closest?.(excluded) || !parent.closest?.(regions)) return;
      if (text.get(tNode)?.to === tNode.nodeValue) return;
      const words = String(tNode.nodeValue || '').replace(/\s+/g, ' ').trim();
      if (COSMIC_CHROME_ZH_ANCHORS.has(words)) delayedExternalNodes.add(parent);
    };
    if (node.nodeType === 3) {
      checkText(node);
    } else if (node.nodeType === 1 && !node.closest?.(excluded)) {
      const stack = [node];
      let steps = 0;
      while (stack.length && steps < 60) {
        steps++;
        const cur = stack.pop();
        if (cur.nodeType === 3) checkText(cur);
        else if (cur.nodeType === 1 && !cur.matches?.(excluded)) {
          for (const child of cur.childNodes || []) stack.push(child);
        }
      }
    }
    if (delayedExternalNodes.size >= 2) {
      yieldAndRollback('external-delayed');
      return true;
    }
    return false;
  }

  function recordConflict(node, nextValue, prev) {
    if (!autoYield || yielded) return false;
    const now = Date.now();
    if (nextValue !== prev.from && COSMIC_ZH_RE.test(String(nextValue || ''))) {
      externalOverrides.add(node);
      if (externalOverrides.size >= 2) {
        yieldAndRollback('conflict-breaker');
        return true;
      }
    }
    conflicts.push({ node, at: now });
    while (conflicts.length && now - conflicts[0].at > 3000) conflicts.shift();
    const counts = new Map();
    for (const item of conflicts) counts.set(item.node, (counts.get(item.node) || 0) + 1);
    let bouncingNodes = 0;
    for (const count of counts.values()) {
      if (count >= 3) { yieldAndRollback('conflict-breaker'); return true; }
      if (count >= 2) bouncingNodes++;
    }
    if (bouncingNodes >= 2) {
      yieldAndRollback('conflict-breaker');
      return true;
    }
    return false;
  }

  const watched = new MutationObserver(records => {
    if (yielded || destroyed) return;
    try {
    for (const record of records) {
      const { target, type } = record;
      const element = target.nodeType === 1 ? target : target.parentElement;
      if (!element) continue;
      if (type === 'childList') {
        const blocked = element.closest(excluded);
        if (blocked) {
          if (!blocked.matches('[contenteditable="true"]') || !blocked.closest('[data-testid="agent-input-box"]')) continue;
          for (const node of record.addedNodes) {
            if (node.nodeType === 1 && (node.matches(editableField) || node.querySelector(editableField))) branches.add(node);
          }
          if (!pruneDetached) pruneDetached = [...record.removedNodes].some(node => node.nodeType === 1
            && (node.matches(editableField) || node.querySelector(editableField)));
          continue;
        }
        for (const node of record.addedNodes) {
          if (node.nodeType === 1 || node.nodeType === 3) {
            if (inspectDelayedExternal(node)) return;
            branches.add(node);
          }
        }
        if (record.removedNodes.length && !pruneDetached) {
          pruneDetached = Boolean(element.closest(regions) || [...record.removedNodes].some(node =>
            node.nodeType === 1 && (node.matches(tracked) || node.querySelector(tracked))));
        }
      } else if (type === 'characterData') {
        const prev = text.get(target);
        if (prev && prev.to !== target.nodeValue && !element.closest(excluded) && element.closest(regions)) {
          if (recordConflict(target, target.nodeValue, prev)) return;
          changed.add(target);
        } else if (!prev && !element.closest(excluded) && element.closest(regions)) {
          if (inspectDelayedExternal(target)) return;
          changed.add(target);
        }
      } else if (!attrs.includes(record.attributeName)) {
        if (element.matches(tracked) && !element.closest(excluded)) branches.add(element);
      } else if (attributes.get(target)?.get(record.attributeName)?.to !== target.getAttribute(record.attributeName)
        && (element.matches(special) || (!element.closest(excluded) && element.closest(regions)))) {
        changed.add(target);
      }
    }
    if (branches.size || changed.size || pruneDetached) schedule();
    } catch {}
  });
  watched.observe(html, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: [...attrs, 'data-testid', 'data-slot', 'role', 'aria-modal'],
  });
  if (autoYield) {
    recheckTimer = setTimeout(() => {
      recheckTimer = 0;
      if (yielded || destroyed) return;
      try {
        const hit = detectExternalPlugin() || detectLocalizedChrome();
        if (hit) yieldAndRollback(hit);
      } catch {}
    }, 1200);
  }
  branches.add(html);
  schedule();
  return {
    get yielded() { return yielded; },
    get reason() { return yieldReason; },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (!yielded) teardown();
    },
  };
}
