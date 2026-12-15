import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { saveActivityData, getActivityData, getQuestionPassForStudent } from '../firebase/firestore'
import { getNextActivityPath, getPreviousActivityPath, getActivityIdFromPath, getExhibitionHallFromActivityId } from '../utils/activityOrder'
import { checkAnswer, checkMultipleAnswers, ANSWERS } from '../utils/answerCheck'
import ActivityFooter from './ActivityFooter'
import CorrectAnswer from './CorrectAnswer'
import ErrorToast from './ErrorToast'
import '../pages/activities/ActivityCommon.css'
import '../pages/1_King_of_Joseon/1_Start.css'
import '../pages/SeoulHistoryMuseum/1_Seoul_Joseon/1_Start.css'
import '../pages/SeoulHistoryMuseum/2_Seoul_Empire/1_Start.css'
import '../pages/SeoulHistoryMuseum/3_Seoul_Colonial/1_Start.css'
import '../pages/SeoulHistoryMuseum/4_Seoul_Growth/1_Start.css'

function QuestionPage({ user, questionData }) {
  const navigate = useNavigate()
  const location = useLocation()
  
  const {
    activityId,
    questionNumber,
    title,
    description,
    image,
    answerField,
    answerPlaceholder,
    explanation,
    customCss,
    inputType = 'single',
    multipleCount = 5,
    multipleLabels = [],
  } = questionData

  const [answer, setAnswer] = useState(inputType === 'multiple' ? Array(multipleCount).fill('') : '')
  const [saved, setSaved] = useState(false)
  const [showCorrectAnswer, setShowCorrectAnswer] = useState(false)
  const [error, setError] = useState('')
  // 선생님이 '모두 정답 처리'한 문제 ('school' | 'class' | null)
  const [passScope, setPassScope] = useState(null)

  const currentActivityId = getActivityIdFromPath(location.pathname)
  const previousPath = currentActivityId ? getPreviousActivityPath(currentActivityId) : null
  const exhibitionHall = currentActivityId ? getExhibitionHallFromActivityId(currentActivityId) : null
  
  // 서울역사박물관 문제인지 확인
  const isSeoulHistoryMuseum = location.pathname.includes('/SeoulHistoryMuseum/') ||
    location.pathname.includes('/2_Seoul_Empire/') ||
    location.pathname.includes('/3_Seoul_Colonial/') ||
    location.pathname.includes('/4_Seoul_Growth/') ||
    location.pathname.includes('/1_Seoul_Joseon/')
  
  // 전시관 이름 결정
  const getExhibitionHallName = () => {
    // 서울역사박물관 Zone 확인
    if (location.pathname.includes('/1_Seoul_Joseon/')) {
      return 'Zone 1'
    }
    if (location.pathname.includes('/2_Seoul_Empire/')) {
      return 'Zone 2'
    }
    if (location.pathname.includes('/3_Seoul_Colonial/')) {
      return 'Zone 3'
    }
    if (location.pathname.includes('/4_Seoul_Growth/')) {
      return 'Zone 4'
    }
    // 고궁박물관 전시관
    if (exhibitionHall === '2_Royal_Life') {
      return '왕실생활'
    }
    if (exhibitionHall === '3_Empire_of_Korea') {
      return '대한제국'
    }
    if (exhibitionHall === '4_Palace_Painting') {
      return '궁중서화'
    }
    if (exhibitionHall === '5_Royal_Ritual') {
      return '왕실의례'
    }
    if (exhibitionHall === '6_Science_Culture') {
      return '과학문화'
    }
    return '조선국왕'
  }

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError('')
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [error])

  const loadData = async () => {
    getQuestionPassForStudent(user.uid, activityId).then(setPassScope)
    const result = await getActivityData(user.uid, activityId, user.email)
    if (result.success && result.data) {
      if (inputType === 'multiple') {
        if (result.data[answerField] && Array.isArray(result.data[answerField])) {
          setAnswer(result.data[answerField])
        }
      } else {
        setAnswer(result.data[answerField] || '')
      }
    }
  }

  const handleBack = () => {
    if (previousPath) {
      navigate(previousPath)
    } else if (isSeoulHistoryMuseum) {
      // 서울역사박물관의 경우 해당 Zone의 Start 페이지로
      if (location.pathname.includes('/1_Seoul_Joseon/')) {
        navigate('/1_Seoul_Joseon/1_Start')
      } else if (location.pathname.includes('/2_Seoul_Empire/')) {
        navigate('/2_Seoul_Empire/1_Start')
      } else if (location.pathname.includes('/3_Seoul_Colonial/')) {
        navigate('/3_Seoul_Colonial/1_Start')
      } else if (location.pathname.includes('/4_Seoul_Growth/')) {
        navigate('/4_Seoul_Growth/1_Start')
      } else {
        navigate('/seoul-history-museum-hall-list')
      }
    } else {
      navigate('/1_King_of_Joseon/1_Start')
    }
  }

  const handleAnswerChange = (value, index = null) => {
    if (inputType === 'multiple' && index !== null) {
      const newAnswers = [...answer]
      newAnswers[index] = value
      setAnswer(newAnswers)
    } else {
      setAnswer(value)
    }
    setError('')
  }

  const handleSave = async () => {
    setError('')
    
    if (inputType === 'multiple') {
      const answerCheck = checkMultipleAnswers(activityId, answerField, answer)
      if (!answerCheck.correct) {
        setError(answerCheck.message)
        return
      }
    } else {
      if (!answer.trim()) {
        setError('답을 입력해주세요.')
        return
      }

      const answerCheck = checkAnswer(activityId, answerField, answer)
      if (!answerCheck.correct) {
        setError('다시 생각해보세요.')
        return
      }
    }

    const saveData = { [answerField]: answer }
    const result = await saveActivityData(user.uid, activityId, saveData, questionData)
    
    if (result.success) {
      setSaved(true)
      setShowCorrectAnswer(true)
    } else {
      setError(result.error || '저장에 실패했습니다.')
    }
  }

  if (showCorrectAnswer) {
    return (
      <CorrectAnswer
        explanation={explanation}
        score={10}
        activityId={currentActivityId}
        userId={user.uid}
        userEmail={user.email}
        theme={isSeoulHistoryMuseum ? 'blue' : 'purple'}
        passedByTeacher={!!passScope}
        onReplay={() => {
          setShowCorrectAnswer(false)
          setSaved(false)
        }}
      />
    )
  }

  // CSS 클래스 결정
  const getCardClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-problem-card'
      if (customCss.includes('Ceiling')) return 'activity-seal-problem-card'
      if (customCss.includes('Clothing')) return 'activity-clothing-problem-card'
      if (customCss.includes('Nature')) return 'activity-nature-problem-card'
    }
    return 'activity-problem-card'
  }

  const getImageWrapperClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-image-wrapper'
      if (customCss.includes('Ceiling')) return 'activity-seal-image-wrapper'
      if (customCss.includes('Clothing')) return 'activity-clothing-image-wrapper'
      if (customCss.includes('Nature')) return 'activity-nature-image-wrapper'
    }
    return 'activity-image-wrapper'
  }

  const getBadgeClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-badge'
      if (customCss.includes('Ceiling')) return 'activity-seal-badge'
      if (customCss.includes('Clothing')) return 'activity-clothing-badge'
      if (customCss.includes('Nature')) return 'activity-nature-badge'
    }
    return 'activity-badge'
  }

  const getContentClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-content'
      if (customCss.includes('Ceiling')) return 'activity-seal-content'
      if (customCss.includes('Clothing')) return 'activity-clothing-content'
      if (customCss.includes('Nature')) return 'activity-nature-content'
    }
    return 'activity-content'
  }

  const getTitleClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-problem-title'
      if (customCss.includes('Ceiling')) return 'activity-seal-problem-title'
      if (customCss.includes('Clothing')) return 'activity-clothing-problem-title'
      if (customCss.includes('Nature')) return 'activity-nature-problem-title'
    }
    return 'activity-problem-title'
  }

  const getDividerClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-divider'
      if (customCss.includes('Ceiling')) return 'activity-seal-divider'
      if (customCss.includes('Clothing')) return 'activity-clothing-divider'
      if (customCss.includes('Nature')) return 'activity-nature-divider'
    }
    return 'activity-divider'
  }

  const getDescriptionClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-description'
      if (customCss.includes('Ceiling')) return 'activity-seal-description'
      if (customCss.includes('Clothing')) return 'activity-clothing-description'
      if (customCss.includes('Nature')) return 'activity-nature-description'
    }
    return 'activity-description'
  }

  const getErrorClass = () => {
    if (customCss) {
      if (customCss.includes('Seal')) return 'activity-seal-error'
      if (customCss.includes('Ceiling')) return 'activity-seal-error'
      if (customCss.includes('Clothing')) return 'activity-clothing-error'
      if (customCss.includes('Nature')) return 'activity-nature-error'
    }
    return 'activity-error'
  }

  // Zone별 CSS 클래스 결정
  const getZoneClass = (baseName) => {
    if (!isSeoulHistoryMuseum) return `joseon-royal-court-${baseName}`
    
    if (location.pathname.includes('/2_Seoul_Empire/')) {
      return `seoul-empire-${baseName}`
    } else if (location.pathname.includes('/3_Seoul_Colonial/')) {
      return `seoul-colonial-${baseName}`
    } else if (location.pathname.includes('/4_Seoul_Growth/')) {
      return `seoul-growth-${baseName}`
    } else {
      return `seoul-joseon-${baseName}`
    }
  }

  // 정답 처리된 문제에서 보여 줄 정답
  const correctAnswerText = (() => {
    const value = ANSWERS[activityId]?.[answerField]
    return Array.isArray(value) ? value.join(', ') : value || ''
  })()

  const paddingBottom = passScope ? '140px' : inputType === 'multiple' ? '420px' : '180px'
  const containerClass = isSeoulHistoryMuseum 
    ? getZoneClass('start-container')
    : 'joseon-royal-court-start-container'
  const headerClass = isSeoulHistoryMuseum
    ? getZoneClass('header')
    : 'joseon-royal-court-header'
  const backButtonClass = isSeoulHistoryMuseum
    ? getZoneClass('back-button')
    : 'joseon-royal-court-back-button'
  const headerTitleClass = isSeoulHistoryMuseum
    ? getZoneClass('header-title')
    : 'joseon-royal-court-header-title'
  const searchButtonClass = isSeoulHistoryMuseum
    ? getZoneClass('search-button')
    : 'joseon-royal-court-search-button'
  const contentClass = isSeoulHistoryMuseum
    ? getZoneClass('content')
    : 'joseon-royal-court-content'

  return (
    <div className={containerClass}>
      <header className={headerClass}>
        <button 
          className={backButtonClass}
          onClick={handleBack}
        >
          <span className="material-symbols-outlined">arrow_back_ios_new</span>
        </button>
        <h2 className={headerTitleClass}>{getExhibitionHallName()}</h2>
        <button 
          className={searchButtonClass}
          onClick={() => navigate('/student/messages')}
        >
          <span className="material-symbols-outlined">mail</span>
        </button>
      </header>

      <main className={contentClass} style={{ paddingBottom }}>
        <article className={getCardClass()}>
          {/* 사진은 잘리지 않도록 원본 비율 그대로 표시 */}
          <div className={getImageWrapperClass()}>
            <img className="activity-photo" src={image} alt={title} />
            <div className={getBadgeClass()}>
              <span>문제 {questionNumber}</span>
            </div>
          </div>

          <div className={getContentClass()}>
            <h2 className={getTitleClass()}>{title}</h2>
            <div className={getDividerClass()}></div>
            <p className={getDescriptionClass()}>
              {description}
            </p>
          </div>
        </article>

        {passScope && (
          <div className="activity-pass-notice" role="status">
            <span className="material-symbols-outlined">verified</span>
            <div>
              <p className="activity-pass-notice-title">선생님이 정답 처리한 문제예요</p>
              <p className="activity-pass-notice-text">
                이 유물은 지금 전시되어 있지 않아 {passScope === 'school' ? '우리 학교' : '우리 반'} 모두 정답으로 처리했어요.
              </p>
              {correctAnswerText && (
                <p className="activity-pass-notice-answer">정답: {correctAnswerText}</p>
              )}
            </div>
          </div>
        )}

        <ErrorToast message={error} isVisible={!!error} />
      </main>

      <div style={{ 
        position: 'fixed', 
        bottom: 0, 
        left: '50%', 
        transform: 'translateX(-50%)',
        width: '100%',
        maxWidth: 'var(--page-max)',
        zIndex: 40 
      }}>
        {passScope ? (
          <div className="activity-pass-footer">
            <button
              type="button"
              className="activity-pass-next-btn"
              onClick={() => setShowCorrectAnswer(true)}
            >
              해설 보고 다음 문제로
              <span className="material-symbols-outlined">arrow_forward</span>
            </button>
          </div>
        ) : inputType === 'multiple' ? (
          <ActivityFooter
            answerValue=""
            onAnswerChange={() => {}}
            onSubmit={handleSave}
            saved={saved}
            showAnswerInput={false}
          >
            <div className="activity-nature-inputs-container">
              {answer.map((item, index) => (
                <div key={index} className="activity-input-wrapper">
                  <label className="activity-input-label" htmlFor={`${answerField}-${index}`}>
                    {multipleLabels[index] || `${index + 1}번째`}
                  </label>
                  <div className="activity-input-icon-wrapper">
                    <span className="material-symbols-outlined activity-input-icon">edit_note</span>
                  </div>
                  <input
                    id={`${answerField}-${index}`}
                    name={`${answerField}-${index}`}
                    type="text"
                    value={item}
                    onChange={(e) => handleAnswerChange(e.target.value, index)}
                    placeholder={multipleLabels[index] || `${index + 1}번째`}
                    className="activity-answer-input"
                  />
                </div>
              ))}
            </div>
          </ActivityFooter>
        ) : (
          <ActivityFooter
            answerValue={answer}
            onAnswerChange={handleAnswerChange}
            onSubmit={handleSave}
            saved={saved}
            answerPlaceholder={answerPlaceholder}
            answerId={answerField}
          />
        )}
      </div>
    </div>
  )
}

export default QuestionPage


